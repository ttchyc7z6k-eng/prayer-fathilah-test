'use strict';
const http=require('node:http');
const {createHash,createECDH}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {eventList,events}=require('./prayer-engine.cjs');
const webpush=require('web-push');
const {forecastEvent}=require('./moon-engine.cjs');
const {eclipseEvents}=require('./eclipse-engine.cjs');
const {checkOffice,officePayload}=require('./office-engine.cjs');
const WINDOW=90000;
const hash=s=>createHash('sha256').update(s).digest('hex');
const topic=s=>hash(s).slice(0,32);
const bad=(message,status=400)=>Object.assign(new Error(message),{status});
function validSubscription(s){
 if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048)throw bad('Invalid subscription');
 let u;try{u=new URL(s.endpoint)}catch{throw bad('Invalid endpoint')}
 // Do not accept arbitrary outbound URLs from clients (SSRF prevention).
 const h=u.hostname;
 const trusted=h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h==='notify.windows.com'||h.endsWith('.notify.windows.com');
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!trusted)throw bad('Unsupported push endpoint');
 const k=s.keys||{};
 if(typeof k.p256dh!=='string'||typeof k.auth!=='string'||!/^[\w-]+$/.test(k.p256dh)||!/^[\w-]+$/.test(k.auth))throw bad('Invalid encryption keys');
 const pub=Buffer.from(k.p256dh,'base64url'),auth=Buffer.from(k.auth,'base64url');
 if(pub.length!==65||pub[0]!==4||auth.length!==16)throw bad('Invalid encryption keys');
 try{const k=createECDH('prime256v1');k.generateKeys();k.computeSecret(pub)}catch{throw bad('Invalid P-256 point')}
 return {endpoint:u.href,keys:{p256dh:k.p256dh,auth:k.auth}};
}
function validPrefs(p){
 if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||
 !['ar','en'].includes(p.lang)||!['12','24'].includes(p.clock)||typeof p.zone!=='string'||p.zone.length>80||typeof p.crescentForecast!=='boolean'||typeof p.eclipse!=='boolean'||(p.officeAnnouncement!==undefined&&typeof p.officeAnnouncement!=='boolean')||typeof p.crescentWeather!=='boolean'||![-2,-1,0,1,2].includes(p.hijriOffset))throw bad('Invalid preferences');
 try{new Intl.DateTimeFormat('en',{timeZone:p.zone})}catch{throw bad('Invalid time zone')}
 if(!Array.isArray(p.starts)||p.starts.length>4||p.starts.some(v=>!events.includes(v)))throw bad('Invalid event selection');
 return {lat:p.lat,lon:p.lon,zone:p.zone,lang:p.lang,clock:p.clock,starts:[...new Set(p.starts)],crescentForecast:p.crescentForecast,eclipse:p.eclipse,officeAnnouncement:p.officeAnnouncement===true,crescentWeather:p.crescentWeather,hijriOffset:p.hijriOffset};
}
function readBody(req){
 return new Promise((resolve,reject)=>{
  let size=0, chunks=[];req.on('data',c=>{size+=c.length;if(size>16384){reject(bad('Body too large',413));req.destroy()}else chunks.push(c)});
  req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString()))}catch{reject(bad('Invalid JSON'))}});req.on('error',reject);
 });
}
function makeService({dbPath='kitaban.sqlite',origin,publicKey,send,now=Date.now,log=console.error,maxDevices=10000,officeProvider=checkOffice,productionLimits=false}){
 if(!origin||!publicKey||typeof send!=='function')throw Error('Missing service configuration');
 const db=new DatabaseSync(dbPath);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS official_release(slot INTEGER PRIMARY KEY, version TEXT NOT NULL, firstSeen INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL, subscription TEXT NOT NULL, prefs TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, last_test INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS deliveries(device TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE, event TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(device,event));
 CREATE INDEX IF NOT EXISTS deliveries_at ON deliveries(at);`);
 const get=db.prepare('SELECT * FROM devices WHERE id=?'), byEndpoint=db.prepare('SELECT id FROM devices WHERE endpoint=?'), del=db.prepare('DELETE FROM devices WHERE id=?');
 const put=db.prepare('INSERT INTO devices (id,endpoint,subscription,prefs,created,updated) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET endpoint=excluded.endpoint,subscription=excluded.subscription,prefs=excluded.prefs,updated=excluded.updated');
 const claim=db.prepare('INSERT OR IGNORE INTO deliveries (device,event,at) VALUES (?,?,?)');
 const unclaim=db.prepare('DELETE FROM deliveries WHERE device=? AND event=?');
 const list=db.prepare('SELECT * FROM devices');
 const cleanup=db.prepare('DELETE FROM deliveries WHERE at<?');
 const lastTest=db.prepare('UPDATE devices SET last_test=? WHERE id=? AND last_test<=?');
 let running=false,forecastRunning=false,lastForecast=0,officeRunning=false,lastOffice=0;
 // Bound new enrollments and explicit test pushes to reduce public API abuse.
 // Existing registered devices may still synchronize without consuming enrollment budget.
 const quotas={registration:[],test:[]};
 function limit(kind,count){if(!productionLimits)return;const t=now(),a=quotas[kind];while(a.length&&a[0]<=t-60000)a.shift();if(a.length>=count)throw bad('Please retry in one minute',429);a.push(t)}
 async function deliver(row,payload,ttl=90){
  try{await send(JSON.parse(row.subscription),JSON.stringify(payload),{TTL:ttl,urgency:'high',topic:topic(payload.id),timeout:10000});return 'accepted'}
  catch(e){
   const status=e.statusCode||e.status||0;
   if(status===404||status===410){const cur=get.get(row.id);if(cur?.endpoint===row.endpoint)del.run(row.id);return 'expired'}
   // Retry only explicit throttling or server failures; ambiguous network failures
   // are not resent to avoid duplicate messages. The topic also coalesces pending pushes.
   log('Push delivery failure: '+status);return status===429||status>=500?'retry':'failed';
  }
 }
 async function scheduleForecasts(){
  if(forecastRunning||now()-lastForecast<300000)return;forecastRunning=true;lastForecast=now();
  try{
   const rows=list.all().filter(r=>JSON.parse(r.prefs).crescentForecast);let i=0;
   await Promise.all(Array.from({length:Math.min(10,rows.length)},async()=>{
    while(i<rows.length){
     const row=rows[i++];try{
      const e=await forecastEvent(JSON.parse(row.prefs),now()),cur=get.get(row.id);
      if(!e||!cur||cur.updated!==row.updated||now()>=e.expires)continue;
      if(!claim.run(row.id,e.id,now()).changes)continue;
      const result=await deliver(cur,e,Math.max(1,Math.min(3600,Math.ceil((e.expires-now())/1000))));
      if(result==='retry'&&get.get(row.id))unclaim.run(row.id,e.id);
     }catch{log('Crescent forecast evaluation failed')}
    }
   }));
  }finally{forecastRunning=false}
 }
 async function scheduleOffice(){
  if(officeRunning||now()-lastOffice<600000)return;
  const rows=list.all().filter(r=>JSON.parse(r.prefs).officeAnnouncement===true);if(!rows.length)return;
  officeRunning=true;lastOffice=now();
  try{
   const a=await officeProvider(now());if(!a||a.expires<=now())return;
   let i=0;await Promise.all(Array.from({length:Math.min(10,rows.length)},async()=>{
    while(i<rows.length){
     const row=rows[i++],cur=get.get(row.id);if(!cur||JSON.parse(cur.prefs).officeAnnouncement!==true||now()>=a.expires)continue;
     const e=officePayload(a,JSON.parse(cur.prefs).lang);if(!claim.run(cur.id,e.id,now()).changes)continue;
     const result=await deliver(cur,e,Math.max(1,Math.min(3600,Math.ceil((a.expires-now())/1000))));
     if(result==='retry'&&get.get(cur.id))unclaim.run(cur.id,e.id);
    }
   }));
  }catch{log('Office announcement source unavailable or unverified')}
  finally{officeRunning=false}
 }
 const releaseQuery=db.prepare('SELECT version,firstSeen FROM official_release WHERE slot=1');
 const saveRelease=db.prepare('INSERT OR REPLACE INTO official_release VALUES(1,?,?)');
 let polling=false,nextPoll=0;
 async function checkRelease(){
  if(polling||now()<nextPoll)return;
  polling=true;nextPoll=now()+60000;
  try{
   const base='https://ttchyc7z6k-eng.github.io/prayer-fathilah-test/official/';
   const read=async file=>{
    const r=await fetch(base+file+'?releaseCheck='+Math.floor(now()/60000),{redirect:'error',signal:AbortSignal.timeout(12000),cache:'no-store'});
    if(!r.ok)throw Error('fetch');
    return r.text();
   };
   const sw=await read('sw.js');
   const version=/^const RELEASE='(\d{1,4}\.\d{1,4}\.\d{1,4})'/.exec(sw)?.[1];
   if(!version)return;
   const score=v=>v.split('.').reduce((n,x)=>n*10000+Number(x),0);
   const old=releaseQuery.get();
   if(score(version)<score(old?.version||'22.1.3'))return;
   if(!old||score(version)>score(old.version)){
    if(!(await read('index.html')).includes('<footer dir="ltr">v'+version+'</footer>'))return;
    saveRelease.run(version,now());
    console.log('Official release verified v'+version);
   }
   const start=releaseQuery.get().firstSeen;
   if(now()-start>=86400000)return;
   const id='release-'+version;
   const rows=list.all().filter(r=>r.created<=start);
   let i=0;
   const counts={accepted:0,retry:0,expired:0,failed:0};
   await Promise.all(Array.from({length:Math.min(6,rows.length)},async()=>{
    while(i<rows.length){
     const row=get.get(rows[i++].id);
     if(!row||row.created>start||!claim.run(row.id,id,now()).changes)continue;
     const ar=JSON.parse(row.prefs).lang==='ar';
     const result=await deliver(row,{id,title:ar?'كتابًا موقوتًا':'Kitaban Mawquta',body:(ar?'يوجد تحديث، الإصدار ':'Update available: ')+'v'+version,view:'home'},86400);
     counts[result]++;
     if(result==='retry')unclaim.run(row.id,id);
    }
   }));
   if(!old||old.version!==version||Object.values(counts).some(Boolean))console.log('Release push v'+version+' '+JSON.stringify(counts));
  }catch{log('Official release check failed')}
  finally{polling=false}
 }
 async function scheduleOnce(){
  if(running)return;running=true;
  try{
   const t=now();cleanup.run(t-40*86400000);
   const rows=list.all(), jobs=[];
   for(const row of rows){
    try{const prefs=JSON.parse(row.prefs);let eclipse=[];try{eclipse=eclipseEvents(prefs,t)}catch{log('Local eclipse calculation failed')}for(const e of [...eventList(prefs,t),...eclipse])if(e.at>=row.created&&e.at<=t&&t-e.at<WINDOW)jobs.push({row,event:e})}catch{log('Invalid stored prayer configuration')}
   }
   let i=0;await Promise.all(Array.from({length:Math.min(20,jobs.length)},async()=>{
    while(i<jobs.length){
     const {row,event}=jobs[i++],cur=get.get(row.id),age=now()-event.at;
     if(!cur||cur.updated!==row.updated||age<0||age>=WINDOW)continue;
     if(!claim.run(row.id,event.id,now()).changes)continue;
     const result=await deliver(cur,event,Math.max(1,Math.ceil((WINDOW-age)/1000)));
     if(result==='retry'&&get.get(row.id))unclaim.run(row.id,event.id);
    }
   }));
  }finally{running=false}
 }
 function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))}
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.method==='GET'&&req.url==='/health')return json(res,200,{ok:true,version:'22.1.3',release:releaseQuery.get()?.version||null});
   if(req.headers.origin!==origin)throw bad('Origin not allowed',403);
   res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
   res.setHeader('Access-Control-Allow-Methods','GET, PUT, POST, DELETE, OPTIONS');
   res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
   if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
   const path=new URL(req.url,'http://localhost').pathname;
   if(path==='/v1/key'&&req.method==='GET')return json(res,200,{publicKey});
   const auth=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'');
   if(!auth)throw bad('Authorization required',401);
   const id=hash(auth[1]);
   if(path==='/v1/device'&&req.method==='PUT'){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw bad('Expected JSON',415);
    const data=await readBody(req),sub=validSubscription(data.subscription),prefs=validPrefs(data.prefs);
    const existing=byEndpoint.get(sub.endpoint);
    if(existing&&existing.id!==id)throw bad('Endpoint already registered',409);
    if(!get.get(id)){
     if(db.prepare('SELECT count(*) AS n FROM devices').get().n>=maxDevices)throw bad('Service capacity reached',503);
     limit('registration',30);
    }
    const t=now();put.run(id,sub.endpoint,JSON.stringify(sub),JSON.stringify(prefs),t,t);return json(res,200,{registered:true});
   }
   if(path==='/v1/device'&&req.method==='DELETE'){del.run(id);return json(res,200,{removed:true})}
   if(path==='/v1/test'&&req.method==='POST'){
    const row=get.get(id),t=now();if(!row)throw bad('Not subscribed',404);
    if(!lastTest.run(t,id,t-60000).changes)throw bad('Try again in one minute',429);limit('test',30);
    const ar=JSON.parse(row.prefs).lang==='ar';
    const result=await deliver(row,{id:'test-'+t,title:ar?'كتابًا موقوتا — إشعار تجريبي':'Kitaban Mawquta — test notification',body:ar?'هذا إشعار كتابي تجريبي من التطبيق.':'This is a test written notification from the app.',view:'home'},60);
    if(result!=='accepted')throw bad('Push service did not accept message',502);
    return json(res,200,{accepted:true});
   }
   throw bad('Not found',404);
  }catch(e){if(!res.headersSent&&!res.destroyed)json(res,e.status||500,{error:e.status?e.message:'Service error'});if(!e.status)log('Request failed')}
 });
 return {server,db,checkRelease,scheduleOnce,scheduleForecasts,scheduleOffice};
}
function configuration(){
 const {KITABAN_APP_ORIGIN:origin,VAPID_PUBLIC_KEY:publicKey,VAPID_PRIVATE_KEY:privateKey,VAPID_SUBJECT:subject}=process.env;
 if(!origin||!publicKey||!privateKey||!subject)throw Error('Set KITABAN_APP_ORIGIN, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT');
 webpush.setVapidDetails(subject,publicKey,privateKey);
 return {origin,publicKey,dbPath:process.env.KITABAN_DB||'kitaban.sqlite',maxDevices:Number(process.env.KITABAN_MAX_DEVICES||500),productionLimits:true,send:(...args)=>webpush.sendNotification(...args)};
}
if(require.main===module){
 // Railway mounts persistent volumes at runtime with root ownership.
 if(process.getuid&&process.getuid()===0&&process.env.KITABAN_DB==='/data/kitaban.sqlite'){
  const fs=require('node:fs'),path=require('node:path'),data='/data';
  fs.mkdirSync(data,{recursive:true,mode:0o700});fs.chownSync(data,1000,1000);fs.chmodSync(data,0o700);
  for(const name of ['kitaban.sqlite','kitaban.sqlite-shm','kitaban.sqlite-wal']){
   const p=path.join(data,name);if(fs.existsSync(p)){fs.chownSync(p,1000,1000);fs.chmodSync(p,0o600)}
  }
  process.setgroups([]);process.setgid(1000);process.setuid(1000);
 }
 process.umask(0o077);
 const service=makeService(configuration());
  const run=()=>{service.checkRelease().catch(()=>console.error("Release check failed"));service.scheduleOnce().catch(()=>console.error('Scheduler error'));service.scheduleForecasts().catch(()=>console.error('Forecast scheduler error'));service.scheduleOffice().catch(()=>console.error('Office scheduler error'))};
  service.server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>{console.log('Kitaban push server ready');run()});
  setInterval(run,15000);
}
module.exports={makeService,validSubscription,validPrefs};
