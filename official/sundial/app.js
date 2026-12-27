/* Local application state and controls. No network calls, no tracking. */
const $=id=>document.getElementById(id),VERSION='1.0.3',embedded=window.parent!==undefined&&window.parent!==window&&new URLSearchParams(location.search||'').get('embed')==='1',KEY=embedded?'kitaban-sundial-view':'shams-v1-prefs',defaultLoc={ar:'الكويت',en:'Kuwait',lat:29.27,lon:48.02,zone:'Asia/Kuwait'};
const cities=[
['الكويت','Kuwait',29.27,48.02,'Asia/Kuwait'],['المنامة','Manama',26.22,50.59,'Asia/Bahrain'],['الرياض','Riyadh',24.71,46.68,'Asia/Riyadh'],['القطيف','Qatif',26.56,50,'Asia/Riyadh'],['الدمام','Dammam',26.42,50.09,'Asia/Riyadh'],['الأحساء','Al-Ahsa',25.38,49.59,'Asia/Riyadh'],['جدة','Jeddah',21.54,39.17,'Asia/Riyadh'],['مكة','Makkah',21.42,39.83,'Asia/Riyadh'],['المدينة المنورة','Medina',24.47,39.61,'Asia/Riyadh'],['الدوحة','Doha',25.29,51.53,'Asia/Qatar'],['دبي','Dubai',25.2,55.27,'Asia/Dubai'],['أبوظبي','Abu Dhabi',24.45,54.38,'Asia/Dubai'],['مسقط','Muscat',23.59,58.4,'Asia/Muscat'],['بغداد','Baghdad',33.31,44.37,'Asia/Baghdad'],['البصرة','Basra',30.51,47.81,'Asia/Baghdad'],['النجف','Najaf',32,44.33,'Asia/Baghdad'],['كربلاء','Karbala',32.62,44.02,'Asia/Baghdad'],['بيروت','Beirut',33.89,35.5,'Asia/Beirut'],['دمشق','Damascus',33.51,36.29,'Asia/Damascus'],['عمّان','Amman',31.95,35.93,'Asia/Amman'],['القاهرة','Cairo',30.04,31.24,'Africa/Cairo'],['طهران','Tehran',35.69,51.39,'Asia/Tehran'],['مشهد','Mashhad',36.3,59.61,'Asia/Tehran'],['قم','Qom',34.64,50.88,'Asia/Tehran'],['إسطنبول','Istanbul',41.01,28.98,'Europe/Istanbul'],['لندن','London',51.51,-.13,'Europe/London'],['بريستول','Bristol',51.45,-2.59,'Europe/London'],['باريس','Paris',48.86,2.35,'Europe/Paris'],['تورونتو','Toronto',43.65,-79.38,'America/Toronto'],['نيويورك','New York',40.71,-74.01,'America/New_York'],['لوس أنجلوس','Los Angeles',34.05,-118.24,'America/Los_Angeles'],['سيدني','Sydney',-33.87,151.21,'Australia/Sydney'],['جاكرتا','Jakarta',-6.2088,106.8456,'Asia/Jakarta'],['سورابايا','Surabaya',-7.2575,112.7521,'Asia/Jakarta'],['سنغافورة','Singapore',1.3521,103.8198,'Asia/Singapore'],['كوالالمبور','Kuala Lumpur',3.139,101.6869,'Asia/Kuala_Lumpur'],['ترومسو','Tromsø',69.6492,18.9553,'Europe/Oslo']
].map(([ar,en,lat,lon,zone])=>({ar,en,lat,lon,zone}));
let prefs={loc:defaultLoc,auto:true,lang:'ar',fiqh:'sistani',hijri:0,hijriBase:0,hijriHistory:[],pitch:24,yaw:0,declination:0,qibla:false};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}if(!prefs.loc||!valid(prefs.loc.lat)||!valid(prefs.loc.lon))prefs.loc=defaultLoc;
const sendParent=(type,data={})=>{if(embedded)window.parent.postMessage({type,...data},location.origin==='null'?'*':location.origin)};
let applyingParent=false,lastShared='',embeddedActive=true;
function sharedPrefs(){return {fiqh:prefs.fiqh,lang:prefs.lang,hijri:prefs.hijri,hijriBase:prefs.hijriBase,hijriHistory:prefs.hijriHistory}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch(e){}if(embedded&&!applyingParent){const shared=JSON.stringify(sharedPrefs());if(shared!==lastShared){lastShared=shared;sendParent('shams:prefs',{prefs:sharedPrefs()})}}};
const tr=(a,b)=>prefs.lang==='ar'?a:b, locName=()=>prefs.loc[prefs.lang]||prefs.loc.ar;
let sim=false,simT=Date.now(),dir=0,simSpeed=60,simDirection=1,unlocked=false,compassOn=false,heading=0,gotHeading=false,lastFrame=performance.now(),lastDraw=0,lastText=0,scrub=null,force=true,geoToken=0;
const currentTime=()=>sim?simT:Date.now();
// During drag, interpolate the astronomical TIME, not the screen coordinates.
function advanceScrub(now){
 if(!scrub)return false;
 const u=clamp((now-scrub.start)/scrub.duration),e=1-(1-u)*(1-u);
 simT=scrub.from+(scrub.to-scrub.from)*e;
 if(u>=1){simT=scrub.to;scrub=null}
 return true;
}
function scrubTo(target,now=performance.now()){
 advanceScrub(now);dir=0;
 const distance=Math.abs(target-simT);
 if(distance<1000){simT=target;scrub=null;return}
 scrub={from:simT,to:target,start:now,duration:clamp(90+distance/M*.7,100,480)};
}
function finishScrub(){if(scrub){simT=scrub.to;scrub=null}}
function setLoc(loc,auto){prefs.loc=loc;prefs.auto=auto;save();fillLocation();force=true;updateNow()}
function addOption(select,text,value){const o=document.createElement('option');o.textContent=text;o.value=value;select.append(o)}
function populate(){
 document.documentElement.lang=prefs.lang;document.documentElement.dir=prefs.lang==='ar'?'rtl':'ltr';
 for(const el of document.querySelectorAll('[data-ar]'))el.textContent=el.dataset[prefs.lang];
 $('lang').value=prefs.lang;$('declination').value=prefs.declination;$('hijriOffset').value=prefs.hijri;populateSpeed();
 $('city').replaceChildren();cities.forEach((c,i)=>addOption($('city'),c[prefs.lang],i));
 $('marja').replaceChildren();fiqhChoices.forEach(([id,g])=>addOption($('marja'),g[prefs.lang],id));$('marja').value=prefs.fiqh;sourceNote();updateHomeFiqh();fillLocation();updateControls();force=true
}
function fillLocation(){$('lat').value=prefs.loc.lat;$('lon').value=prefs.loc.lon;$('zone').value=prefs.loc.zone;$('locationName').textContent=locName();let i=cities.findIndex(c=>c.ar===prefs.loc.ar);if(i>=0)$('city').value=i}
function sourceNote(){const g=getFiqh(prefs.fiqh);$('sourceNote').textContent=[g[prefs.lang==='ar'?'source':'sourceEn'],g[prefs.lang==='ar'?'note':'noteEn'],prefs.fiqh==='unified'?tr('فضيلة العصر لا تشمل الخامنئي في التوقيت الموحّد.','Unified Asr excludes Khamenei.'):null].filter(Boolean).join(' — ')}
function updateHomeFiqh(){
 const g=getFiqh(prefs.fiqh);
 $('marjaCaption').textContent=legacyGroupIds.includes(prefs.fiqh)?tr('اختر المرجع من مجموعتك السابقة','Choose your individual authority'):prefs.fiqh==='unified'?tr('التوقيت الموحّد · فضيلة العصر لا تشمل الخامنئي','Unified timing · Asr excludes Khamenei'):tr('حساب الفضائل بحسب فتاوى المرجع: ','Fathilah rulings: ')+g[prefs.lang];
}
function selectFiqh(id){
 if(!fiqhChoiceIds.includes(id))return;
 prefs.fiqh=id;save();$('marja').value=id;sourceNote();updateHomeFiqh();force=true;updateNow();
}
function homeFiqhChooser(){
 const list=$('homeMarjaList');list.replaceChildren();let selected=null;
 for(const [id,g] of fiqhChoices){
  const b=document.createElement('button'),label=document.createElement('span'),mark=document.createElement('b');
  b.type='button';b.className='pickRow';b.setAttribute('aria-pressed',String(prefs.fiqh===id));label.textContent=g[prefs.lang];mark.textContent=prefs.fiqh===id?'✓':'';b.append(label,mark);b.onclick=()=>{selectFiqh(id);closeDialog($('homeMarjaDialog'));$('marjaBtn').focus({preventScroll:true})};list.append(b);if(prefs.fiqh===id)selected=b;
 }
 openDialog('homeMarjaDialog');if(selected&&selected.scrollIntoView)selected.scrollIntoView({block:'nearest'});
}
function updateControls(){
 $('qToggle').setAttribute('aria-pressed',String(prefs.qibla));$('viewBtn').setAttribute('aria-pressed',String(unlocked));$('lockText').textContent=unlocked?tr('مفتوحة','Unlocked'):tr('مثبتة','Locked');$('dial').classList.toggle('unlocked',unlocked);
 $('simBtn').setAttribute('aria-pressed',String(sim));$('simPanel').hidden=!sim;$('clockLine').hidden=sim;
 $('compass').setAttribute('aria-pressed',String(compassOn));$('compassLabel').textContent=compassOn?tr('إيقاف البوصلة','Disable compass'):tr('تشغيل البوصلة','Enable compass');$('compassCorrection').hidden=!compassOn;
 $('play').setAttribute('aria-pressed',String(dir!==0));$('play').textContent=dir!==0?'Ⅱ':simDirection<0?'◀':'▶';$('play').setAttribute('aria-label',dir!==0?tr('إيقاف المحاكاة','Pause simulation'):tr('تشغيل المحاكاة','Play simulation'));
} 
function populateSpeed(){const sel=$('speed');sel.replaceChildren();for(const sign of [1,-1])for(const n of [1,10,60,360,600,1800,3600])addOption(sel,(sign===1?'▶ ':'◀ ')+'×'+n,sign*n);sel.value=String(simSpeed*simDirection)
}
function offsetOn(day){let n=Date.parse(day+'T00:00:00Z');for(let i=prefs.hijriHistory.length-1;i>=0;i--)if(prefs.hijriHistory[i].from<=n)return prefs.hijriHistory[i].offset;return prefs.hijriBase??prefs.hijri}
function clockText(t){const p=fmtParts(t,prefs.loc.zone);return pad(p.hour)+':'+pad(p.minute)}
function naturalText(n){let map={'قبل الزوال':'Before solar noon','الزوال':'Solar noon','بداية الزوال':'Start of solar noon','الشروق':'Sunrise','الغروب':'Sunset','بعد الزوال':'After solar noon','الفجر الصادق':'True dawn','الثلث الأول من الليل':'First third of night','الثلث الثاني من الليل':'Second third of night','الثلث الأخير من الليل':'Last third of night','الثلث الثالث من الليل':'Third of night','منتصف الليل الشرعي':'Islamic midnight','الليل':'Night'};return tr(n,map[n]||n)}
const prayerEn={'الفجر':'Fajr','الظهر':'Dhuhr','العصر':'Asr','المغرب':'Maghrib','العشاء':'Isha','صلاة الليل':'Night prayer'};
function makeSpan(s,c){let e=document.createElement('span');e.textContent=s;e.style.color=c;return e}
const naturalColors={'الشروق':'#e4c58b','الغروب':'#ed9c56','الفجر الصادق':'#9ddbf7','قبل الزوال':'#a9afaa','الزوال':'#f3d36a','بداية الزوال':'#f3d36a','بعد الزوال':'#e9c67a','منتصف الليل الشرعي':'#ffa668','الثلث الأول من الليل':'#aec7dc','الثلث الثاني من الليل':'#a6c8b6','الثلث الثالث من الليل':'#a1ddb4','الليل':'#aec7dc'};
function naturalColor(n){return naturalColors[n]||'#b9cfbb'}
function stateText(s){
 $('phase').replaceChildren();
 if(s.adhan){const [name,,tint]=s.adhan,enNames={'الفجر':'Fajr','الظهرين':'Dhuhr and Asr','العشاءين':'Maghrib and Isha'};$('phase').append(makeSpan(tr('حان الآن موعد أذان '+name,'It is time for the '+enNames[name]+' adhan'),tint))}
 if(s.active.length){for(const [name,,,color] of s.active)$('phase').append(makeSpan(tr('فضيلة '+name,prayerEn[name]+' Fathilah'),color))}
 else if(!s.adhan||['الشروق','الغروب','بداية الزوال','الفجر الصادق'].includes(s.natural))$('phase').append(makeSpan(naturalText(s.natural),naturalColor(s.natural)));
 if(s.midnight&&(s.natural!=='منتصف الليل الشرعي'||s.active.length||s.adhan))$('phase').append(makeSpan(naturalText('منتصف الليل الشرعي'),'#ffa668'));
 if(s.nightThird&&(s.natural!==s.nightThird||s.active.length||s.adhan)){const el=makeSpan(naturalText(s.nightThird),naturalColor(s.nightThird));el.className='nightThird';$('phase').append(el)}
 $('fraction').textContent=s.frac===null?'—':s.frac+'/7';$('fraction').style.color=s.t<s.s.transit&&s.sunAbove?'#a9afaa':s.sunAbove?'#9cf1df':'#a9afaa';
 $('shadowLength').hidden=!s.sunAbove||!valid(s.p.shadow)||s.frac>=100;$('shadowLength').textContent=!$('shadowLength').hidden?tr('الظل الفعلي: ','Actual shadow: ')+(s.p.shadow*7).toFixed(1)+'/7':'';
 $('angleCell').hidden=!prefs.qibla;$('angleValue').textContent=s.guide.defined?s.guide.angle.toFixed(1).replace(/\.0$/,'')+'°':'—';
 if(s.guide.defined){const side=s.guide.delta>=0?tr('يمين','right'):tr('يسار','left');$('angleText').textContent=s.alignment==='shadow'?tr('القبلة باتجاه الظل','Qibla along shadow'):s.alignment==='sun'?tr('القبلة عكس اتجاه الظل','Qibla opposite shadow'):prefs.lang==='ar'?side+' الظل':(s.guide.reverse?'From the shadow, opposite direction, ':'From shadow, ')+side}
 else $('angleText').textContent=tr('لا ظل شمسي قابل للقياس','No measurable solar shadow');
 $('guideHint').textContent=prefs.qibla&&s.alignment==='none'&&s.guide.defined&&s.guide.reverse?tr('صحّح الزاوية من الظل ثم اعكس الاتجاه','Apply the shown angle from the shadow, then face the opposite direction'):'';
 // Alignment remains visible even when the guide is closed.
 if(s.alignment!=='none'&&!prefs.qibla)$('guideHint').textContent=s.alignment==='shadow'?tr('القبلة باتجاه الظل','Qibla along shadow'):tr('القبلة عكس اتجاه الظل','Qibla opposite shadow');
 const d=new Date(s.t),l=prefs.lang==='ar'?'ar-KW-u-nu-latn':'en-GB';$('weekday').textContent=new Intl.DateTimeFormat(l,{timeZone:prefs.loc.zone,weekday:'long'}).format(d);
 $('greg').textContent=new Intl.DateTimeFormat(l,{timeZone:prefs.loc.zone,day:'numeric',month:'long',year:'numeric'}).format(d);
 $('hijri').textContent=new Intl.DateTimeFormat(tr('ar-KW-u-ca-islamic-civil-nu-arab','en-GB-u-ca-islamic-civil'),{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(Date.parse(s.date+'T00:00:00Z')+offsetOn(s.date)*D));
 $('notice').hidden=!s.unavailable;$('notice').textContent=tr('بعض الظواهر الفلكية غير متحققة في هذا اليوم؛ لا تُعيَّن لها أوقات افتراضية.','Some solar events do not occur on this date; no synthetic times are assigned.');
 $('clockLine').hidden=sim;$('simBanner').hidden=true;$('digitalClock').textContent=clockText(s.t);
}
function syncSimulation(){if(!sim)return;const p=fmtParts(simT,prefs.loc.zone);if(document.activeElement!==$('simDate'))$('simDate').value=localDate(simT,prefs.loc.zone);if(document.activeElement!==$('simTime'))$('simTime').value=pad(p.hour)+':'+pad(p.minute);if(document.activeElement!==$('simRange')&&!scrub)$('simRange').value=p.hour*60+p.minute}
const canvas=$('dial'),ctx=canvas.getContext('2d'),faceCache=document.createElement('canvas');
function updateNow(forceDial=true,updateText=true){
 const s=stateAt(currentTime(),prefs.loc,prefs.fiqh);if(updateText){stateText(s);syncSimulation()}
 if(forceDial){const dpi=Math.min(2,window.devicePixelRatio||1),rect=canvas.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width*dpi)),h=Math.max(1,Math.round(rect.width/1.02*dpi));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 paintDial(ctx,w,h,s,{pitch:prefs.pitch,heading:compassOn&&gotHeading?heading+prefs.declination+prefs.yaw:prefs.yaw+(compassOn?prefs.declination:0)},{qibla:prefs.qibla,background:typeof faceCache.getContext==='function'?faceCache:null})}
}
function frame(now){
 const elapsed=Math.min(1000,Math.max(0,now-lastFrame));lastFrame=now;
 if(!embeddedActive||document.hidden){requestAnimationFrame(frame);return}
 const wasScrubbing=sim&&advanceScrub(now);
 if(sim&&dir!==0){simT+=elapsed*simSpeed*dir;if(simT<Date.UTC(1900,0,1)||simT>Date.UTC(2100,11,31,23,59)){dir=0;simT=clamp(simT,Date.UTC(1900,0,1),Date.UTC(2100,11,31,23,59));updateControls()}}
 const moving=sim&&(dir!==0||wasScrubbing);
 // Draw every animation frame during motion; throttle DOM writes independently.
 const freq=moving?0:1000;
 if(force||now-lastDraw>=freq){const updateText=force||!moving||now-lastText>=80||(wasScrubbing&&!scrub);force=false;lastDraw=now;if(updateText)lastText=now;updateNow(true,updateText)}
 requestAnimationFrame(frame)
}
function openDialog(id){const d=$(id);if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','')}
function closeDialog(d){if(d.close)d.close();else d.removeAttribute('open')}
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>closeDialog(b.closest('dialog'))));
 $('locationBtn').onclick=()=>{if(embedded){sendParent('shams:location');return}fillLocation();openDialog('locationDialog')};
 $('settingsBtn').onclick=()=>openDialog('settingsDialog');$('marjaBtn').onclick=homeFiqhChooser;
 $('qToggle').onclick=()=>{prefs.qibla=!prefs.qibla;save();updateControls();force=true};
 $('viewBtn').onclick=()=>{unlocked=!unlocked;updateControls();force=true};
 $('lang').onchange=e=>{prefs.lang=e.target.value;save();populate()};
 $('marja').onchange=e=>selectFiqh(e.target.value);
 $('hijriOffset').onchange=e=>{const v=+e.target.value,d=Date.parse(localDate(Date.now(),prefs.loc.zone)+'T00:00:00Z');prefs.hijriHistory=prefs.hijriHistory.filter(x=>x.from!==d);prefs.hijriHistory.push({from:d,offset:v});prefs.hijriHistory.sort((a,b)=>a.from-b.from);prefs.hijri=v;save();force=true};
 function setCorrection(v){if(!valid(v))v=0;prefs.declination=Math.round(signed(v*RAD)/RAD*10)/10;$('declination').value=String(prefs.declination);save();force=true}
 $('declination').onchange=e=>setCorrection(Number(String(e.target.value).replace('−','-').replace(',','.')));
 $('declMinus').onclick=()=>setCorrection(prefs.declination-1);$('declPlus').onclick=()=>setCorrection(prefs.declination+1);
 $('resetView').onclick=()=>{prefs.pitch=24;prefs.yaw=0;save();force=true;closeDialog($('settingsDialog'))};
 $('applyCity').onclick=()=>{geoToken++;setLoc(cities[+$('city').value],false);closeDialog($('locationDialog'))};
 $('applyManual').onclick=()=>{let lat=+$('lat').value,lon=+$('lon').value,zone=$('zone').value;try{if($('lat').value===''||$('lon').value===''||!valid(lat)||!valid(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error();new Intl.DateTimeFormat('en',{timeZone:zone});geoToken++;setLoc({ar:'موقع مخصص',en:'Custom location',lat,lon,zone},false);closeDialog($('locationDialog'))}catch(e){$('locationStatus').textContent=tr('تحقق من الإحداثيات والمنطقة الزمنية.','Check coordinates and time zone.')}};
 function requestGPS(explicit=false){if(!navigator.geolocation){$('locationStatus').textContent=tr('تحديد الموقع غير متاح. اختر موقعًا يدويًا.','Geolocation unavailable; choose a location manually.');return}const token=++geoToken;prefs.auto=true;save();$('locationStatus').textContent=tr('جارٍ تحديد الموقع…','Locating…');let get=high=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{enableHighAccuracy:high,timeout:high?12000:18000,maximumAge:0}));
 (async()=>{try{let pos;try{pos=await get(true)}catch(e){if(e.code===1||token!==geoToken)throw e;pos=await get(false)}if(token!==geoToken)return;const {latitude:lat,longitude:lon}=pos.coords,zone=Intl.DateTimeFormat().resolvedOptions().timeZone;let near=cities.map(c=>({c,d:Math.hypot((lat-c.lat)*111,(lon-c.lon)*111*Math.cos(lat*RAD))})).sort((a,b)=>a.d-b.d)[0];setLoc({ar:near.d<50?near.c.ar:'موقعي الحالي',en:near.d<50?near.c.en:'My location',lat,lon,zone},true);$('locationStatus').textContent='';if(explicit)closeDialog($('locationDialog'))}catch(e){if(token!==geoToken)return;$('locationStatus').textContent=tr('تعذر تحديد الموقع. الموقع المختار محفوظ؛ يمكنك اختياره يدويًا.','Could not get location. Previous location retained; choose manually.')}})()}
 $('gps').onclick=()=>requestGPS(true);
 $('simBtn').onclick=()=>{finishScrub();if(!sim){sim=true;simT=Date.now();dir=0}else{sim=false;dir=0}updateControls();force=true};
 function applyTime(){finishScrub();const dt=$('simDate').value,tm=$('simTime').value;if(!dt||!tm)return;let [h,m]=tm.split(':').map(Number);simT=localToUTC(dt,h+m/60,prefs.loc.zone);dir=0;updateControls();force=true}
 $('simDate').onchange=applyTime;$('simTime').onchange=applyTime;$('simRange').oninput=e=>{const n=+e.target.value,wasPlaying=dir!==0;scrubTo(localToUTC(localDate(scrub?scrub.to:simT,prefs.loc.zone),n/60,prefs.loc.zone));if(wasPlaying)updateControls();if(!scrub)force=true};
 $('speed').value=String(simSpeed*simDirection);$('speed').onchange=e=>{const v=+e.target.value;if(!v)return;simSpeed=Math.abs(v);simDirection=Math.sign(v);if(dir)dir=simDirection;updateControls();force=true};$('play').onclick=()=>{finishScrub();lastFrame=performance.now();dir=dir?0:simDirection;updateControls();force=true};$('live').onclick=()=>{finishScrub();sim=false;dir=0;updateControls();force=true};
 let pointer=null;canvas.addEventListener('pointerdown',e=>{if(!unlocked)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);e.preventDefault()});
 canvas.addEventListener('pointermove',e=>{if(!unlocked||!pointer||pointer.id!==e.pointerId)return;prefs.pitch=clamp(prefs.pitch+(e.clientY-pointer.y)*.25,7,65);if(!compassOn)prefs.yaw=mod(prefs.yaw-(e.clientX-pointer.x)*.7,360);pointer.x=e.clientX;pointer.y=e.clientY;force=true});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{if(pointer){pointer=null;save()}});
 let orientationHandler=e=>{if(!compassOn)return;let h=valid(e.webkitCompassHeading)?e.webkitCompassHeading:e.absolute&&valid(e.alpha)?mod(360-e.alpha,360):NaN;if(valid(h)){heading=h;gotHeading=true;$('compassStatus').textContent=tr('البوصلة نشطة. راعِ معايرة الجهاز وتصحيح الانحراف المغناطيسي عند الحاجة.','Compass active. Calibrate device and apply magnetic correction if needed.');force=true}};
 window.addEventListener('deviceorientation',orientationHandler);window.addEventListener('deviceorientationabsolute',orientationHandler);
 $('compass').onclick=async()=>{if(compassOn){compassOn=false;gotHeading=false;$('compassStatus').textContent='';updateControls();force=true;return}try{if(typeof DeviceOrientationEvent==='undefined')throw Error();if(typeof DeviceOrientationEvent.requestPermission==='function'&&(await DeviceOrientationEvent.requestPermission())!=='granted')throw Error();compassOn=true;gotHeading=false;prefs.yaw=0;updateControls();$('compassStatus').textContent=tr('بانتظار قراءة البوصلة. أمسك الجهاز أفقيًا.','Waiting for compass; hold the device flat.');force=true}catch(e){$('compassStatus').textContent=tr('لم يُمنح إذن البوصلة أو المستشعر غير متاح.','Compass permission denied or sensor not available.')}};
 $('refresh').onclick=()=>{finishScrub();dir=0;force=true;if(prefs.auto&&!sim&&!embedded)requestGPS(false)};
 try{for(const z of Intl.supportedValuesOf('timeZone')){const o=document.createElement('option');o.value=z;$('zones').append(o)}}catch(e){}
 window.addEventListener('resize',()=>{force=true});document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();force=true});
 populate();updateNow();requestAnimationFrame(frame);
 if(!embedded&&prefs.auto&&location.protocol!=='file:')requestGPS(false);
 if(!embedded&&'serviceWorker' in navigator&&location.protocol!=='file:'&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('./sw.js').catch(()=>{});

if(embedded){
 document.documentElement.classList.add('embedded');
 window.addEventListener('message',e=>{
  if(e.source!==window.parent||e.origin!==location.origin)return;const d=e.data||{};
  if(d.type==='kitaban:state'){
   applyingParent=true;const r=d.prefs||{};
   if(r.loc&&valid(r.loc.lat)&&valid(r.loc.lon))prefs.loc=r.loc;
   for(const k of ['fiqh','lang','hijri','hijriBase','hijriHistory','auto'])if(r[k]!==undefined)prefs[k]=r[k];
   lastShared=JSON.stringify(sharedPrefs());save();populate();updateNow();applyingParent=false;
  }
  if(d.type==='kitaban:active'){embeddedActive=!!d.active;if(!embeddedActive){finishScrub();dir=0;compassOn=false;gotHeading=false;$('compassStatus').textContent='';updateControls()}force=true}
 });
 const sendHeight=()=>sendParent('shams:height',{height:Math.ceil(document.querySelector('main').getBoundingClientRect().height)+2});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(sendHeight).observe(document.querySelector('main'));
 sendParent('shams:ready');sendHeight();
}
