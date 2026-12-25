// Retire only the old root registration. Never unregister the official app.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const base=new URL(self.registration.scope);
 if(base.pathname!=='/prayer-fathilah-test/')return;
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const old=windows.filter(c=>{const u=new URL(c.url);return u.origin===base.origin&&(u.pathname===base.pathname||u.pathname===base.pathname+'index.html')});
 try{const sub=await self.registration.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch{}
 try{for(const key of await caches.keys())if(/^prayer-v[0-9]/.test(key))await caches.delete(key)}catch{}
 await self.registration.unregister();
 await Promise.allSettled(old.map(c=>{
  const url=new URL('official/',base), view=new URL(c.url).searchParams.get('view');
  if(view==='home'||view==='moon')url.searchParams.set('view',view);
  return c.navigate(url.href);
 }));
})()));
