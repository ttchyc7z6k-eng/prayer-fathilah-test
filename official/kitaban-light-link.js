// Private opt-in settings bridge of Kitaban: visible synchronization feedback.
(() => {
  if(window.kitabanLights)return; // Avoid duplicate listeners if the connection is retried.
  const KEY='kitabanPrivateLightsLab1', DAYS=400, WEEK=7*KL.DAY;
  let pairing;try{pairing=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
  let timer=null,busy=false,pending=false,pendingForce=false,status='';
  const lang=(ar,en)=>prefs.lang==='en'?en:ar, el=id=>document.getElementById(id);
  const escLocal=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  function persist(){localStorage.setItem(KEY,JSON.stringify(pairing));}
  function say(text){status=text;if(el('klStatus'))el('klStatus').textContent=text;}
  function syncLabel(){return busy?lang('جارٍ المزامنة…','Synchronising…'):lang('مزامنة الآن','Sync now');}
  function syncButton(){const b=el('klSyncButton');if(b){b.textContent=syncLabel();b.setAttribute('aria-busy',String(busy));}}
  function confirmedPair(){return !!(pairing&&endpointOk(pairing.endpoint)&&/^[0-9a-f]{64}$/i.test(pairing.key||'')&&(pairing.confirmed===true||pairing.lastSync>0));}
  function fieldPlaceholder(kind){return confirmedPair()?lang('تم الربط','Paired'):kind==='url'?lang('أدخل الرابط','Enter URL'):lang('أدخل الرمز','Enter code');}
  function updatePairFields(){for(const [id,kind] of [['klEndpoint','url'],['klKey','key']]){const e=el(id);if(e){e.placeholder=fieldPlaceholder(kind);e.classList.toggle('klPaired',confirmedPair());}}}
  function pairStatus(){return confirmedPair()?lang('تم ربط هذا الجهاز. اضغط مزامنة الآن لتحديث الإضاءة.','This device is paired. Press Sync now to update the lights.'):lang('هذا الجهاز غير مربوط. أدخل رابط البرمجية ورمز الربط ثم اضغط ربط الإضاءة.','This device is not paired. Enter the controller URL and pairing code, then press Pair lights.');}
  function relevant(){
    const home=pairing.home, site=home.zone+'|'+home.lat.toFixed(2)+'|'+home.lon.toFixed(2);
    return {fiqh:prefs.fiqh,home,dawn:{wait:prefs.dawn?.wait??14,sites:{[site]:prefs.dawn?.sites?.[site]||{}}},enabled:pairing.enabled};
  }
  function fingerprint(){return JSON.stringify(relevant());}
  function endpointOk(url){
    try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='script.google.com'&&/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname)&&!u.search&&!u.hash;}catch(e){return false;}
  }
  async function makePlan(snap){
    const generatedAt=Date.now(), first=new Intl.DateTimeFormat('en-CA',{timeZone:snap.home.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(generatedAt);
    const start=Date.parse(first+'T00:00:00Z')-KL.DAY,rows=[];
    const source={...prefs,...snap.home,fiqh:snap.fiqh,dawn:snap.dawn};
    for(let i=0;i<DAYS+1;i++){
      const d=new Date(start+i*KL.DAY).toISOString().slice(0,10);
      // Use exact Kitaban schedule, not a duplicated solar or fiqh formula.
      const pp=prefs,zz=zone;try{prefs=source;zone=source.zone;rows.push(KL.row(d,schedule(d,source.fiqh)))}finally{prefs=pp;zone=zz}
      if(i%20===19){say(lang('حساب الجدول '+(i+1)+'/'+(DAYS+1),'Calculating '+(i+1)+'/'+(DAYS+1)));await new Promise(r=>setTimeout(r,0))}
    }
    return KL.validate({version:KL.VERSION,generatedAt,fiqh:snap.fiqh,zone:snap.home.zone,enabled:snap.enabled.slice(),rows});
  }
  async function post(op,plan){
    const config=pairing;
    if(!config||!endpointOk(config.endpoint))throw Error('No pairing');
    const response=await fetch(config.endpoint,{method:'POST',mode:'cors',credentials:'omit',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({key:config.key,op,plan}),redirect:'follow'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const json=await response.json();if(!json.ok)throw Error(json.error||'Rejected');
    return json;
  }
  async function sync(force=false){
    if(!pairing){if(force)say(pairStatus());return;}
    if(!endpointOk(pairing.endpoint)||!(/^[0-9a-f]{64}$/i.test(pairing.key||''))){if(force)say(lang('الربط غير مكتمل. أدخل الرابط ورمز الربط ثم اضغط ربط الإضاءة.','Pairing is incomplete. Enter the URL and pairing code, then press Pair lights.'));return;}
    if(busy){pending=true;pendingForce=pendingForce||force;if(force)say(lang('المزامنة جارية؛ سيُنفّذ طلبك بعدها.','Synchronisation is already running; your request will follow.'));return;}
    const f=fingerprint();
    if(!force&&f===pairing.lastFingerprint&&Date.now()-pairing.lastSync<WEEK)return;
    busy=true;syncButton();say(lang('بدأت المزامنة؛ جارٍ حساب مواقيت الصلاة…','Synchronisation started; calculating prayer times…'));
    try{
      // Yield immediately so the user sees the feedback before a long calculation.
      await new Promise(r=>setTimeout(r,0));
      const snap=structuredClone(relevant()),plan=await makePlan(snap);
      if(!pairing||fingerprint()!==f){pending=!!pairing;return}
      say(lang('جارٍ إرسال الجدول وتحديث الإضاءة الفعلية…','Sending the timetable and applying the current lighting…'));
      const reply=await post('sync',plan);
      if(!pairing||fingerprint()!==f){pending=!!pairing;return}
      if(reply.meta?.generatedAt!==plan.generatedAt||reply.meta?.fiqh!==snap.fiqh)throw Error('Receipt mismatch');
      pairing.confirmed=true;persist();updatePairFields();
      if(reply.scheduled===false){say(lang('حُفظ الجدول؛ سيعيد المشغّل محاولة التنفيذ.','Schedule saved; controller will retry.'));return;}
      pairing.lastFingerprint=f;pairing.lastSync=Date.now();persist();
      say(lang('تمت المزامنة بنجاح حتى '+reply.meta.last+' — '+(reply.mode==='preview'?'محاكاة؛ لم تُشغّل المصابيح':'فعلي؛ تم تحديث الإضاءة الحالية'),
        'Synchronised successfully until '+reply.meta.last+' — '+(reply.mode==='preview'?'preview; no bulbs controlled':'live; current lighting applied')));
    }catch(e){console.warn('Kitaban Lights sync pending:',e);const reason=String(e?.message||'');if(/Unauthorised|No pairing/i.test(reason)){if(pairing){pairing.confirmed=false;pairing.lastSync=0;persist();updatePairFields();}say(lang('فشل التحقق من الربط. تحقق من الرابط ورمز الربط، ثم أعد ربط الإضاءة.','Pairing authentication failed. Check the URL and pairing code, then pair again.'));}else say(lang('لم يتم تأكيد المزامنة؛ تحقق من الاتصال وأعد المحاولة. سيبقى آخر جدول محفوظ فعالاً.','Sync not confirmed; check your connection and try again. The last saved timetable remains active.'))}
    finally{busy=false;syncButton();if(pending){const forceAgain=pendingForce;pending=false;pendingForce=false;clearTimeout(timer);timer=setTimeout(()=>sync(forceAgain),350)}}
  }
  function queueSync(){if(!pairing)return;clearTimeout(timer);timer=setTimeout(()=>sync(),350);}
  async function pair(){
    const endpoint=el('klEndpoint').value.trim()||pairing?.endpoint||'',key=el('klKey').value.trim()||pairing?.key||'';
    if(!endpointOk(endpoint)||!/^[0-9a-f]{64}$/i.test(key)){say(lang('تحقق من رابط النشر ورمز الربط.','Check deployment URL and pairing code.'));return}
    if(prefs.zone!=='Asia/Kuwait'){say(lang('اختر موقع المنزل في الكويت قبل الربط.','Select your Kuwait home location before pairing.'));return}
    const home={zone:prefs.zone,lat:Number(prefs.lat),lon:Number(prefs.lon)};
    pairing={endpoint,key,home,enabled:KL.NAMES.map((_,i)=>!!el('klChoice'+i)?.checked),lastSync:0,confirmed:false};
    persist();el('klEndpoint').value='';el('klKey').value='';updatePairFields();await sync(true);
  }
  function choose(i,on){
    if(pairing){pairing.enabled[i]=on;persist();queueSync()}
  }
  function unpair(){
    // This stops updates only. The last acknowledged plan remains on the controller.
    // Switching physical control off requires a deliberate controller-side cutover.
    if(!confirm(lang('فصل المزامنة فقط؟ سيستمر آخر جدول مؤكد في البرمجية.','Disconnect sync only? The last confirmed plan continues on the controller.')))return;
    pairing=null;localStorage.removeItem(KEY);clearTimeout(timer);for(const id of ['klEndpoint','klKey']){const e=el(id);if(e)e.value='';}updatePairFields();say(lang('تم فصل المزامنة من هذا الجهاز.','This device is unpaired.'));
  }
  function card(){
    const names=prefs.lang==='en'?KL.NAMES:['الفجر','الظهر','العصر','المغرب','العشاء','صلاة الليل'];
    return '<div class="setting"><small>'+lang('ربط خاص لموقع المنزل، لا يتغير عند السفر.','Private home pairing; travel does not move your lights.')+'</small></div>'+
      '<label class="klField" for="klEndpoint"><span>'+lang('رابط برمجية الإضاءة','Lighting controller URL')+'</span><input id="klEndpoint" class="'+(confirmedPair()?'klPaired':'')+'" type="url" dir="ltr" autocapitalize="none" autocomplete="off" placeholder="'+escLocal(fieldPlaceholder('url'))+'"></label>'+
      '<label class="klField" for="klKey"><span>'+lang('رمز الربط الخاص','Private pairing code')+'</span><input id="klKey" class="'+(confirmedPair()?'klPaired':'')+'" type="password" dir="ltr" autocomplete="off" placeholder="'+escLocal(fieldPlaceholder('key'))+'"></label>'+
      '<div class="klPrayerGrid" dir="'+(prefs.lang==='en'?'ltr':'rtl')+'" role="group" aria-label="'+lang('اختيار الصلوات','Choose prayers')+'">'+
      names.map((n,i)=>'<label class="klPrayerChoice" for="klChoice'+i+'"><input id="klChoice'+i+'" type="checkbox" '+((pairing?.enabled?.[i]??true)?'checked':'')+' onchange="kitabanLights.choose('+i+',this.checked)"><span style="color:'+KL.PALETTE[i]+'">'+n+'</span></label>').join('')+'</div>'+
      '<button type="button" class="wide" onclick="kitabanLights.pair()">'+lang('ربط الإضاءة','Pair lights')+'</button>'+
      '<button type="button" class="wide" id="klSyncButton" aria-busy="'+String(busy)+'" onclick="kitabanLights.sync(true)">'+syncLabel()+'</button>'+
      '<button type="button" class="wide" onclick="kitabanLights.unpair()">'+lang('فصل مزامنة هذا الجهاز','Disconnect this device')+'</button>'+
      '<small id="klStatus" role="status" aria-live="polite" style="display:block;min-height:2em;padding:8px 4px">'+escLocal(status||pairStatus())+'</small>';
  }
  window.kitabanLights={card,pair,choose,sync,queueSync,unpair};
  // Settings can be rendered before this script finishes loading.
  const mount=el('klMount');if(mount&&!mount.querySelector('#klEndpoint'))mount.innerHTML=card();
  window.addEventListener('online',queueSync);window.addEventListener('pageshow',queueSync);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueSync()});
  queueSync();
})();
