/* Shared settings bridge. The current Kitaban page remains the authority for
   location, juristic selection, language and Hijri correction. No remote calls. */
(function(){
 const frame=$('sundialFrame'), mount=$('sundialMount'), selector=$('homeViewSwitch'), regular=$('homePrayerView'), sun=$('homeSundialView');
 const prefKey=storagePrefix+'homePresentation',origin=location.origin==='null'?'*':location.origin;
 let current='prayer',ready=false,lastState='',lastActive;
 try{if(localStorage.getItem(prefKey)==='sundial')current='sundial'}catch(e){}
 const send=(type,data={})=>{if(ready&&frame.contentWindow)frame.contentWindow.postMessage({type,...data},origin)};
 function snapshot(){
  const city=prayerCities[prefs.cityIndex],auto=!!prefs.auto,ar=auto?(prefs.name||'موقعي الحالي'):(city?.[0]||prefs.name||'موقع مخصص'),en=auto?(city&&cityEN[prefs.cityIndex]||prefs.name||'My location'):(cityEN[prefs.cityIndex]||prefs.name||'Custom location');
  return {loc:{ar,en,lat:prefs.lat,lon:prefs.lon,zone:prefs.zone,dawn:prefs.dawn},auto,fiqh:prefs.fiqh,lang:prefs.lang,hijri:prefs.hijri,hijriBase:prefs.hijriBase??prefs.hijri,hijriHistory:prefs.hijriHistory||[]};
 }
 function syncPrefs(force=false){
  regular.textContent=prefs.lang==='en'?'Prayer times':'مواقيت الصلاة';
  sun.textContent=prefs.lang==='en'?'Sundial':'المزولة';
  const next=snapshot(),sig=JSON.stringify(next);
  if(ready&&(force||lastState!==sig)){lastState=sig;send('kitaban:state',{prefs:next})}
 }
 function syncView(){
  const home=page===0,active=home&&current==='sundial';selector.hidden=!home;mount.hidden=!active;
  document.body.classList.toggle('sundial-home',active);regular.setAttribute('aria-pressed',String(current==='prayer'));sun.setAttribute('aria-pressed',String(current==='sundial'));
  if(active&&!frame.getAttribute('src'))frame.setAttribute('src','./sundial/index.html?embed=1');
  if(ready&&lastActive!==active){lastActive=active;send('kitaban:active',{active})}
  syncPrefs();
 }
 function choose(n){if(page!==0||current===n)return;current=n;try{localStorage.setItem(prefKey,n)}catch(e){}syncView();$('pageScroll').scrollTop=0}
 regular.onclick=()=>choose('prayer');sun.onclick=()=>choose('sundial');
 window.addEventListener('message',e=>{
  if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
  const d=e.data||{};
  if(d.type==='shams:ready'){ready=true;lastActive=undefined;syncPrefs(true);syncView();return}
  if(!ready)return;
  if(d.type==='shams:height'&&Number.isFinite(d.height)){frame.style.height=Math.max(300,Math.min(2800,d.height))+'px';return}
  if(d.type==='shams:location'&&page===0&&current==='sundial'){showPlace();return}
  if(d.type!=='shams:prefs'||!d.prefs||page!==0||current!=='sundial')return;
  const r=d.prefs;let changed=false;
  if(fiqhChoiceIds.includes(r.fiqh)&&prefs.fiqh!==r.fiqh){prefs.fiqh=r.fiqh;changed=true}
  if(['ar','en'].includes(r.lang)&&prefs.lang!==r.lang){prefs.lang=r.lang;changed=true}
  // Use existing date-history semantics: one correction per civil day.
  if([-2,-1,0,1,2].includes(r.hijri)&&prefs.hijri!==r.hijri){setHijriOffset(r.hijri);changed=false;syncPrefs(true)}
  if(changed){save();tick();syncPrefs(true)}
 });
 window.shamsHome={syncPrefs,syncView};syncView();
})();
