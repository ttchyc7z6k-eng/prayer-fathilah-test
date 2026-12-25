'use strict';
// Isolated test deployment only. Public static UI; a private preview code gates all registrations.
const fs=require('node:fs'),path=require('node:path');
const {timingSafeEqual}=require('node:crypto');
const {makeService}=require('./server.cjs'),webpush=require('web-push');
const {KITABAN_APP_ORIGIN,VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY,VAPID_SUBJECT,PREVIEW_ACCESS_CODE}=process.env;
if(!KITABAN_APP_ORIGIN||!VAPID_PUBLIC_KEY||!VAPID_PRIVATE_KEY||!VAPID_SUBJECT||!/^\d{8}$/.test(PREVIEW_ACCESS_CODE||''))throw Error('Missing preview configuration');
const origin=KITABAN_APP_ORIGIN;
// The persistent mount is created at runtime and may be owned by root.
// Prepare the private database directory, then drop privileges permanently.
if(process.getuid&&process.getuid()===0){
 const data=path.dirname(process.env.KITABAN_DB||'/data/kitaban.sqlite');
 fs.mkdirSync(data,{recursive:true,mode:0o700});
 fs.chownSync(data,1000,1000);fs.chmodSync(data,0o700);
 for(const name of ['kitaban.sqlite','kitaban.sqlite-shm','kitaban.sqlite-wal']){
  const p=path.join(data,name);if(fs.existsSync(p)){fs.chownSync(p,1000,1000);fs.chmodSync(p,0o600)}
 }
 process.setgroups([]);process.setgid(1000);process.setuid(1000);
}
process.umask(0o077);
webpush.setVapidDetails(VAPID_SUBJECT,VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY);
const svc=makeService({dbPath:process.env.KITABAN_DB||'/data/kitaban.sqlite',origin,publicKey:VAPID_PUBLIC_KEY,send:(...args)=>webpush.sendNotification(...args),maxDevices:3,previewDelayMs:30000,log:m=>console.log(m)});
const api=svc.server.listeners('request')[0];svc.server.removeListener('request',api);
const root=path.resolve(__dirname,'../App');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.scriptable':'application/octet-stream'};
let failures=new Map();
svc.server.on('request',(req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);return res.end()}
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');
 if(pathname==='/health'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end('{"ok":true,"version":"21.1.33-test"}')}
 if(pathname.startsWith('/v1/')){
  if(req.method==='GET'&&pathname==='/v1/key'&&!req.headers.origin)req.headers.origin=origin;
  if(req.method==='PUT'&&pathname==='/v1/device'){
   if(req.headers.origin!==origin){res.writeHead(403);return res.end()}
   const now=Date.now(),ip=String(req.headers['x-real-ip']||req.socket.remoteAddress);
   for(const [k,v] of failures)if(v.until<=now)failures.delete(k);
   const recent=failures.get(ip);if(recent?.count>=6){res.writeHead(429);return res.end()}
   const code=Buffer.from(String(req.headers['x-preview-code']||'')),expected=Buffer.from(PREVIEW_ACCESS_CODE);
   if(code.length!==expected.length||!timingSafeEqual(code,expected)){
    if(failures.size<1000||recent)failures.set(ip,{count:(recent?.count||0)+1,until:recent?.until||now+600000});
    res.writeHead(403);return res.end();
   }
   failures.delete(ip);
  }
  // Same-origin non-GET fetches send Origin. The client never sends cross-origin requests.
  return api(req,res);
 }
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
 let file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep)||!types[path.extname(file)]||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 const size=fs.statSync(file).size;res.setHeader('Content-Type',types[path.extname(file)]);res.setHeader('Cache-Control','no-cache');
 if(path.extname(file)==='.mp3'){
  res.setHeader('Accept-Ranges','bytes');
  const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
  if(range&&(range[1]||range[2])){
   const start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2])),end=range[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1;
   if(start>=size||end<start){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
   res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
   return req.method==='HEAD'?res.end():fs.createReadStream(file,{start,end}).pipe(res)
  }
 }
 res.writeHead(200,{'Content-Length':size});return req.method==='HEAD'?res.end():fs.createReadStream(file).pipe(res)
});
const run=()=>{svc.scheduleOnce().catch(()=>console.error('Scheduler error'));svc.scheduleForecasts().catch(()=>console.error('Forecast scheduler error'));svc.scheduleOffice().catch(()=>console.error('Office scheduler error'))};
svc.server.listen(Number(process.env.PORT||8080),'0.0.0.0',()=>{console.log('Kitaban isolated preview ready');run()});setInterval(run,15000);
