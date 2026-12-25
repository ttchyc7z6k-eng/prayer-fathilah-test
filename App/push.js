/* Kitaban written notifications. Independent from the foreground sound alerts. */
(() => {
 'use strict';
 const key='kitabanPushV1', ids=['fajr','dhuhr','maghrib','night'];
 const fresh=()=>({version:2,enabled:false,starts:[...ids],crescentForecast:true,eclipse:true,officeAnnouncement:true,token:'',pendingDelete:false});
 let state=fresh(), api='', publicKey=null, reg=null, ready=false, busy=false, timer=0, lastSync='', message='', problem=false, inFlight=Promise.resolve();
 try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v?.version===1||v?.version===2){state={...fresh(),...v,version:2};state.starts=ids.filter(x=>state.starts.includes(x)||(v.version===1&&x==='night'))}}catch{state=fresh()}
 const w=(ar,en)=>prefs.lang==='en'?en:ar;
 const stored=()=>localStorage.setItem(key,JSON.stringify(state));
 const supported=()=>isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
 const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),x=>x.charCodeAt(0));
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const setMessage=(ar,en,error=false)=>{message=w(ar,en);problem=error;refresh()};
 const cfg=()=>({lat:prefs.lat,lon:prefs.lon,zone:prefs.zone,lang:prefs.lang,clock:prefs.clock,starts:state.starts,crescentForecast:state.crescentForecast===true,eclipse:state.eclipse===true,officeAnnouncement:state.officeAnnouncement===true,hijriOffset:offsetOn(Date.parse(local(new Date())+'T00:00:00Z')),crescentWeather:(()=>{try{return JSON.parse(localStorage.getItem('crescentSettings')||'{}').useWeather!==false}catch{return true}})()});
 async function request(path,method='GET',body){
  if(!api)throw Error('unconfigured');
  const headers={};if(path!=='/v1/key')headers.Authorization='Bearer '+state.token;
  if(body!==undefined)headers['Content-Type']='application/json';
  if(method==='PUT')headers['X-Preview-Code']=localStorage.getItem('kitabanPreviewCode')||'';
  const res=await fetch(api+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
  if(!res.ok){const e=Error('HTTP '+res.status);e.status=res.status;throw e}
  return res.json();
 }
 function card(){
  const n=['الفجر','الظهرين','العشاءين','صلاة الليل'],e=['Fajr','Dhuhr & Asr','Maghrib & Isha','Night prayer'],c=[colors[0],colors[1],colors[3],colors[5]];
  return `<div class="panel pushPanel"><h3>${w('الإشعارات الكتابية','Written notifications')}</h3>
   <small>${w('تظهر على شاشة الهاتف حتى عند إغلاق التطبيق، إذا كان الجهاز متصلاً بالإنترنت.','Appear on your device even when the app is closed, while connected to the internet.')}</small>
   <label class="pushPrayer"><span>${w('رمز النسخة التجريبية','Preview access code')}</span><input type="text" id="previewAccessCode" inputmode="numeric" maxlength="8" autocomplete="off" style="width:110px" oninput="localStorage.setItem('kitabanPreviewCode',this.value)" value="${(localStorage.getItem('kitabanPreviewCode')||'').replace(/[^0-9]/g,'').slice(0,8)}"></label>
   <div class="trySounds"><button type="button" id="pushToggle" onclick="kitabanPush.toggle()">${w('تفعيل الإشعارات','Enable notifications')}</button><button type="button" id="pushTest" onclick="kitabanPush.test()">${w('إرسال إشعار تجريبي','Send test notification')}</button><button type="button" id="pushDelayTest" onclick="kitabanPush.test(true)">${w('اختبار بعد 30 ثانية','Test after 30 seconds')}</button></div>
   <small id="pushStatus" role="status" aria-live="polite"></small>
   <div class="pushChoices"><small>${w('الإشعار عند دخول الوقت (صلاة الليل عند بداية الفضيلة)','Notify at prayer entry (Night prayer at Fathilah start)')}</small>
   ${ids.map((id,i)=>`<label class="pushPrayer"><span style="color:${c[i]}">${w(n[i],e[i])}</span><input type="checkbox" aria-label="${w(n[i],e[i])}" ${state.starts.includes(id)?'checked':''} onchange="kitabanPush.choose('${id}',this.checked)"></label>`).join('')}
   </div>
   <label class="pushPrayer"><span>${w('إمكانية رؤية الهلال (٥١٪ فأكثر)','Crescent visibility forecast (51% or higher)')}</span><input type="checkbox" aria-label="${w('إمكانية رؤية الهلال','Crescent forecast')}" ${state.crescentForecast?'checked':''} onchange="kitabanPush.forecast(this.checked)"></label>
   <small>${w('إشعار توقع الرؤية عند الغروب في آخر الشهر؛ لا يعني ثبوت الهلال.','Evening visibility forecast near month-end; not confirmation of sighting.')}</small>
   <label class="pushPrayer"><span>${w('إعلان مكتب السيد السيستاني (أول الشهر)','Sistani office announcement (first of month)')}</span><input type="checkbox" aria-label="${w('إعلان مكتب السيد السيستاني','Sistani office announcement')}" ${state.officeAnnouncement?'checked':''} onchange="kitabanPush.office(this.checked)"></label>
   <small>${w('إعلان منقول عن مكتب النجف الأشرف عبر مركز الدراسات والبحوث الفلكية، مستقل عن توقع الرؤية.','Najaf office announcement as published by the astronomical research centre, separate from the visibility forecast.')}</small>
   <label class="pushPrayer"><span>${w('الكسوف والخسوف المحلي (قبل ١٥ دقيقة)','Local solar and lunar eclipses (15 min before)')}</span><input type="checkbox" aria-label="${w('الكسوف والخسوف المحلي','Local eclipses')}" ${state.eclipse?'checked':''} onchange="kitabanPush.eclipse(this.checked)"></label>
   <small>${w('يشمل مدة الظاهرة حتى الانجلاء وتوقيته المتوقع.','Includes eclipse duration and expected end time.')}</small>
   <small>${w('يُرسل إلى خدمة الإشعارات الموقع المعتمد والتوقيت واللغة والاختيارات وإعدادات التاريخ الهجري والطقس عند التفعيل. تتحدث المواقيت عند فتح التطبيق وتغيير الموقع.','Enabling shares the selected coordinates, time zone, language, choices, and Hijri and weather preferences with the notification service. Travel updates when the app opens and refreshes location.')}</small>
  </div>`;
 }
 function refresh(){
  const a=document.getElementById('pushToggle'),b=document.getElementById('pushTest'),s=document.getElementById('pushStatus');if(!a||!b||!s)return;
  a.textContent=state.enabled?w('إيقاف الإشعارات','Disable notifications'):w('تفعيل الإشعارات','Enable notifications');
  a.disabled=busy||(!state.enabled&&(!ready||!supported()||Notification.permission==='denied'));
  b.disabled=busy||!state.enabled||!ready;const delayed=document.getElementById('pushDelayTest');if(delayed)delayed.disabled=b.disabled;
  s.textContent=message||(state.pendingDelete?w('تم إيقاف الاستقبال على الجهاز؛ جارٍ حذف الاشتراك من الخدمة.','Notifications disabled on this device; server removal is pending.'):!api?w('الإشعارات غير متصلة بالخدمة بعد.','Push service not connected yet.'):!supported()?w('على iPhone افتح التطبيق من الشاشة الرئيسية. إذا استمرت الرسالة فالجهاز لا يدعم الإشعارات.','On iPhone, open the app from the Home Screen. If this remains, push is unsupported.'):Notification.permission==='denied'?w('الإذن مرفوض. اسمح بالإشعارات من إعدادات الجهاز.','Permission denied. Enable notifications in device settings.'):!ready?w('جارٍ الاتصال بالخدمة…','Connecting to notification service…'):state.enabled?w('الإشعارات مفعّلة.','Notifications enabled.'):w('الإشعارات متوقفة.','Notifications off.'));
  s.style.color=problem?'#f08080':'';
 }
 async function prepare(){
  try{const u=new URL(window.KITABAN_PUSH_API);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error();api=u.href.replace(/\/$/,'')}catch{api='';refresh();return}
  if(!supported()){refresh();return}
  try{
   reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(Error('worker timeout')),12000))]);
   const k=await request('/v1/key');publicKey=bytes(k.publicKey);if(publicKey.length!==65)throw Error('invalid key');
   ready=true;message='';problem=false;
   if(state.pendingDelete&&!state.enabled){await removeRemote();refresh();return}
   if(state.enabled&&Notification.permission!=='granted'){await disable();return}
   if(state.enabled){
    const sub=await reg.pushManager.getSubscription();
    if(!sub){state.enabled=false;state.pendingDelete=true;stored();await removeRemote();setMessage('انتهى الاشتراك. فعّل الإشعارات مرة أخرى.','Subscription expired. Enable notifications again.',true);return}
    const current=new Uint8Array(sub.options.applicationServerKey||[]);
    if(current.length!==publicKey.length||!current.every((x,i)=>x===publicKey[i])){await disable();setMessage('تغيّر مفتاح الخدمة. أعد التفعيل.','Server key changed. Enable again.',true);return}
    queueSync();
   }
  }catch{ready=false;setMessage('تعذر الاتصال بخدمة الإشعارات. أعد فتح التطبيق عند توفر الإنترنت.','Could not connect to push service. Reopen the app when online.',true)}finally{refresh()}
 }
 async function removeRemote(){
  if(!state.token){state.pendingDelete=false;stored();return}
  try{await request('/v1/device','DELETE');state.pendingDelete=false;stored()}catch{state.pendingDelete=true;stored()}
 }
 function queueSync(){
  clearTimeout(timer);if(!state.enabled||!ready)return;
  timer=setTimeout(()=>{inFlight=inFlight.catch(()=>{}).then(sync)},300);
 }
 async function sync(){
  if(!state.enabled||!ready||busy)return;
  try{
   const sub=await reg.pushManager.getSubscription();
   if(!sub||Notification.permission!=='granted'){setTimeout(disable,0);return}
   const data={subscription:sub.toJSON(),prefs:cfg()},fingerprint=JSON.stringify(data);
   if(fingerprint===lastSync)return;
   await request('/v1/device','PUT',data);lastSync=fingerprint;message='';problem=false;refresh();
  }catch{setMessage('تعذرت مزامنة الاختيارات والموقع. ستُعاد المحاولة عند الاتصال.','Could not sync choices and location. Will retry when online.',true)}
 }
 async function toggle(){
  if(state.enabled)return disable();
  if(busy||!ready||!supported())return;
  if(!/^\d{8}$/.test(localStorage.getItem('kitabanPreviewCode')||'')){setMessage('أدخل رمز النسخة التجريبية أولاً.','Enter the preview access code first.',true);return}
  if(state.pendingDelete){setMessage('انتظر حذف الاشتراك السابق وأعد المحاولة.','Wait for previous subscription removal, then retry.',true);await removeRemote();return}
  busy=true;message='';refresh();let sub;
  try{
   if(!state.token){state.token=token();stored()}
   // subscribe is called directly by the user's click; the browser supplies the permission prompt.
   sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
   const data={subscription:sub.toJSON(),prefs:cfg()};
   await request('/v1/device','PUT',data);
   state.enabled=true;state.pendingDelete=false;stored();lastSync=JSON.stringify(data);
   setMessage('تم تفعيل الإشعارات. يمكنك إرسال إشعار تجريبي.','Notifications enabled. You can send a test notification.');
  }catch{
   if(sub)try{await sub.unsubscribe()}catch{}
   state.enabled=false;state.pendingDelete=!!state.token;stored();if(state.pendingDelete)await removeRemote();
   setMessage('لم يتم التفعيل. تحقق من الإذن والاتصال وأعد المحاولة.','Not enabled. Check permission and connection, then retry.',true);
  }finally{busy=false;refresh()}
 }
 async function disable(){
  if(busy)return;
  busy=true;clearTimeout(timer);state.enabled=false;state.pendingDelete=!!state.token;stored();lastSync='';refresh();
  let localOff=false;
  try{const r=reg||await navigator.serviceWorker.getRegistration();const sub=await r?.pushManager.getSubscription();localOff=!sub||await sub.unsubscribe()}catch{}
  await inFlight.catch(()=>{});await removeRemote();
  busy=false;
  if(state.pendingDelete&&!localOff)setMessage('تعذر إيقاف الاشتراك. أعد المحاولة عند الاتصال أو ألغِ إذن الإشعارات من النظام.','Could not stop subscription. Retry online or revoke system notification permission.',true);
  else if(state.pendingDelete)setMessage('تم الإيقاف على الجهاز. حذف بيانات الخدمة معلق حتى الاتصال.','Stopped on device. Server data removal is pending until connected.',true);
  else setMessage('تم إيقاف الإشعارات.','Notifications disabled.');
 }
 async function test(delayed=false){
  if(!state.enabled||busy||!ready)return;
  busy=true;refresh();
  try{if(delayed){const result=await request('/v1/test?delay=30','POST');if(!result.queued)throw Error('not queued');setMessage('سيُرسل الاختبار بعد 30 ثانية. أغلق التطبيق واقفل الجهاز الآن.','Test is scheduled for 30 seconds from now. Close the app and lock your device.');return}await request('/v1/test','POST');setMessage('قبلت خدمة الإشعارات رسالة الاختبار للإرسال. راجع إشعارات الهاتف.','Push service accepted the test for sending. Check device notifications.')}
  catch{setMessage('تعذر إرسال الاختبار. حاول مجدداً بعد دقيقة.','Test could not be sent. Retry in a minute.',true)}
  finally{busy=false;refresh()}
 }
 function choose(id,on){if(!ids.includes(id))return;state.starts=ids.filter(x=>x===id?on:state.starts.includes(x));stored();queueSync()}
 function office(on){state.officeAnnouncement=!!on;stored();queueSync()}
 function eclipse(on){state.eclipse=!!on;stored();queueSync()}
 function forecast(on){state.crescentForecast=!!on;stored();queueSync()}
 function reset(){state.starts=[...ids];state.crescentForecast=true;state.eclipse=true;state.officeAnnouncement=true;stored();const stop=()=>{if(busy){setTimeout(stop,100);return}if(state.enabled||state.pendingDelete)disable()};stop()}
 function init(){prepare();window.addEventListener('online',prepare);document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!ready||state.pendingDelete)prepare();else if(state.enabled){lastSync='';queueSync()}}});setInterval(()=>{if(state.enabled&&!document.hidden){lastSync='';queueSync()}},300000)}
 window.kitabanPush={card,refresh,init,toggle,test,choose,forecast,eclipse,office,queueSync,reset};
})();
