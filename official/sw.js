const RELEASE='23.3.10';
const base=new URL(self.registration.scope),legacy=!base.pathname.endsWith('/official/');
const source=legacy?'./official/index.html':'./index.html';
const prefix=legacy?'prayer-':'kitaban-official-';
const C=prefix+'v'+RELEASE;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./light-plan.js?v=23.2.5','./kitaban-light-link.js?v=23.2.5','./sundial-bridge.js','./sundial/index.html','./sundial/index.html?embed=1','./sundial/profiles.js','./sundial/astronomy.js','./sundial/dial.js','./sundial/app.js','./sundial/manifest.webmanifest','./sundial/icon-192.png','./sundial/icon-512.png','./sundial/apple-touch-icon.png','./eclipse-geometry.js','./ayat-ui.js','./push-config.js','./push.js','./widgets/','./widgets/qr.svg','./widgets/Kitaban-Update.txt','./crescent.js?v=23.3.6','./vendor/astronomy.js','./vendor/world-map.json','./manifest.json','./icon.png','./icon-192.png','./apple-touch-icon.png','./rosette.webp','./yousef-signature.webp','./audio/a1.mp3','./audio/a2.mp3','./audio/a3.mp3','./audio/t1.mp3','./audio/t2.mp3','./audio/t3.mp3'].map(u=>new Request(u,{cache:'reload'})))).then(async()=>{
 const sundial=await (await caches.open(C)).match('./sundial/index.html?embed=1');
 if(!sundial||!(await sundial.text()).includes('name="shams-release" content="1.1.4"'))throw Error('Sundial release pending');
 const r=await fetch(source+'?v='+RELEASE,{cache:'no-store'});
 if(!r.ok||!(await r.clone().text()).includes('<footer dir="ltr">v'+RELEASE+'</footer>'))throw Error('Release pending');
 await (await caches.open(C)).put('./index.html',r);
 await self.skipWaiting();
})));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(prefix)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(legacy&&new URL(e.request.url).pathname.startsWith(base.pathname+'official/'))return;if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith((async()=>{if(e.request.mode==='navigate'){const requested=new URL(e.request.url);if(requested.pathname===new URL('./sundial/index.html',base).pathname){const cache=await caches.open(C);const shell=await cache.match('./sundial/index.html?embed=1');return shell||fetch(e.request)}try{const url=new URL(e.request.url);
 if(url.pathname===new URL('./',self.registration.scope).pathname||url.pathname===new URL('./index.html',self.registration.scope).pathname){
  const shell=await (await caches.open(C)).match('./index.html');
  if(shell)return shell;
  url.pathname=new URL(source,base).pathname;
  url.searchParams.set('v',RELEASE);
 }
 const live=await fetch(url.href,{cache:'no-store'});if(live.ok)return live}catch(err){}}const r=e.request.mode==='navigate'?await caches.open(C).then(c=>c.match(new URL(e.request.url).pathname.endsWith('/widgets/')?'./widgets/':'./index.html')):await caches.open(C).then(c=>c.match(e.request));if(!r)return fetch(e.request);const range=e.request.headers.get('range');if(!range||!new URL(e.request.url).pathname.endsWith('.mp3'))return r;const data=await r.arrayBuffer(),n=data.byteLength,m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});const start=m[1]?Number(m[1]):Math.max(0,n-Number(m[2])),end=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1;if(start>=n||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${start}-${end}/${n}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}})})())});
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting()});

// Web Push must show a visible notification on every delivery (including iOS).
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let p={};try{p=e.data?.json()||{}}catch{}
 let title=typeof p.title==='string'?p.title.slice(0,140).trim():'';
 let body=typeof p.body==='string'?p.body.slice(0,600).trim():'';
 // The OS supplies the app name in its notification attribution.
 const appPrefix=/^(?:كتاب(?:ًا|اً|ا)?\s+موقوت(?:ًا|اً|ا)?|kitaban(?:\s+mawquta)?|prayer\s*(?:&|and)\s*fathilah)(?:\s*[:·–—|\-]\s*|\s*$)/iu;
 title=title.replace(appPrefix,'').trim();
 body=body.replace(appPrefix,'').trim();
 // Use the language of the localized payload; the OS controls the surrounding chrome.
 const language=(title+' '+body).match(/[A-Za-z\u0600-\u06ff]/u)?.[0];
 const ar=language?!/[A-Za-z]/.test(language):p.lang!=='en';
 if(/^release-/.test(p.id||'')){
  const version=title.match(/\b[vV]?(\d+\.\d+\.\d+)\b/)?.[1]||String(p.id).match(/^release-[vV]?(\d+\.\d+\.\d+)(?:$|[-_])/i)?.[1];
  if(version){
   title=ar?'تحديث التطبيق':'App update';
   if(!/\n\s*[•●-]\s/.test(body))body=body.replace(/^[•●-]\s*/,'');
   body=(ar?'الإصدار ':'Version ')+(ar?'\u2066'+version+'\u2069':version)+(body?'\n'+body:'')
  }
 }
 if(!title)title=ar?'تنبيه':'Notification';
 const view=p.view==='moon'?'moon':'home';
 const source=typeof p.source==='string'&&/^https:\/\/arabic\.nojumi\.org\/news\/\d{1,8}$/.test(p.source)?p.source:null;
 await self.registration.showNotification(title,{body,lang:ar?'ar':'en',dir:ar?'rtl':'ltr',icon:'./icon-192.png',tag:typeof p.id==='string'?p.id.slice(0,120):'kitaban',data:{view,source},renotify:false});
 if(/^release-/.test(p.id||""))try{await self.registration.update()}catch{}
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{
 const source=e.notification.data?.source;if(typeof source==='string'&&/^https:\/\/arabic\.nojumi\.org\/news\/\d{1,8}$/.test(source))return self.clients.openWindow(source);
 const target=new URL('./?view='+(e.notification.data?.view==='moon'?'moon':'home'),self.registration.scope).href;
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 for(const client of windows){if(client.url.startsWith(self.registration.scope)&&(!legacy||!client.url.startsWith(base.href+"official/"))){try{await client.navigate(target);return await client.focus()}catch{}}}
 return self.clients.openWindow(target);
})())});
