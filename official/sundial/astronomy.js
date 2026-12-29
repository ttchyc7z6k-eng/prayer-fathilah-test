/* Shams V1.0.0 • NOAA-based method inherited from Prayer Sundial / Kitaban.
   Events outside their astronomical domain are explicitly unavailable (NaN). */
const RAD=Math.PI/180, TAU=2*Math.PI, M=60000, D=86400000;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mod=(v,m)=>((v%m)+m)%m, signed=a=>Math.atan2(Math.sin(a),Math.cos(a));
const valid=Number.isFinite, UTCfmt=new Map(), solCache=new Map(), schedCache=new Map();
const fmtParts=(t,zone)=>{let f=UTCfmt.get(zone);if(!f){f=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});UTCfmt.set(zone,f)}return Object.fromEntries(f.formatToParts(new Date(t)).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]))};
const pad=n=>String(n).padStart(2,'0');
function localDate(t,z){const p=fmtParts(t,z);return p.year+'-'+pad(p.month)+'-'+pad(p.day)}
const localHour=(t,z)=>{const p=fmtParts(t,z);return p.hour+p.minute/60+(p.second+(t%1000)/1000)/3600};
function shiftDate(day,n){return new Date(Date.parse(day+'T00:00:00Z')+n*D).toISOString().slice(0,10)}
const offsetCache=new Map();
function zoneOffset(t,zone){const p=fmtParts(t,zone);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(t/1000)*1000}
function offsetsFor(day,zone){const key=day+'|'+zone;if(!offsetCache.has(key)){
 const base=Date.parse(day+'T00:00:00Z');offsetCache.set(key,[...new Set([-36,-12,12,36].map(h=>zoneOffset(base+h*3600000,zone)))]);if(offsetCache.size>800)offsetCache.delete(offsetCache.keys().next().value)
 }return offsetCache.get(key)}
function wallCandidates(day,hours,zone){const wall=Date.parse(day+'T00:00:00Z')+hours*3600000;
 return offsetsFor(day,zone).map(off=>({t:wall-off,err:zoneOffset(wall-off,zone)-off})).sort((a,b)=>a.t-b.t)
}
function localToUTC(day,hours,zone,reference=null){
 const candidates=wallCandidates(day,hours,zone),exact=candidates.filter(x=>Math.abs(x.err)<1000);
 if(exact.length)return valid(reference)?exact.sort((a,b)=>Math.abs(a.t-reference)-Math.abs(b.t-reference))[0].t:exact[0].t;
 // A spring-forward gap is advanced by exactly the transition offset, never oscillating.
 const next=candidates.filter(x=>x.err>0).sort((a,b)=>a.err-b.err)[0];return (next||candidates[candidates.length-1]).t
}
function offsetLabel(t,zone){const minutes=Math.round(zoneOffset(t,zone)/M),a=Math.abs(minutes);return 'UTC'+(minutes<0?'−':'+')+Math.floor(a/60)+(a%60?':'+pad(a%60):'')}
const Dawn=(()=>{
 const minute=60000,day=86400000,cache=new Map(),zones=new Map(),cities=[[24.71,46.68,"Asia/Riyadh"],[25.29,51.53,"Asia/Qatar"],[25.2,55.27,"Asia/Dubai"],[23.59,58.4,"Asia/Muscat"],[33.31,44.37,"Asia/Baghdad"],[33.89,35.5,"Asia/Beirut"],[33.51,36.29,"Asia/Damascus"],[31.95,35.93,"Asia/Amman"],[41.01,28.98,"Europe/Istanbul"],[-6.2088,106.8456,"Asia/Jakarta"],[1.3521,103.8198,"Asia/Singapore"],[3.139,101.6869,"Asia/Kuala_Lumpur"],[15.37,44.19,"Asia/Aden"],[31.78,35.23,"Asia/Jerusalem"],[15.5,32.56,"Africa/Khartoum"],[36.81,10.18,"Africa/Tunis"],[36.75,3.06,"Africa/Algiers"],[34.02,-6.84,"Africa/Casablanca"],[18.08,-15.98,"Africa/Nouakchott"],[40.41,49.87,"Asia/Baku"],[41.72,44.79,"Asia/Tbilisi"],[34.56,69.21,"Asia/Kabul"],[24.86,67.01,"Asia/Karachi"],[19.08,72.88,"Asia/Kolkata"],[23.81,90.41,"Asia/Dhaka"],[6.93,79.86,"Asia/Colombo"],[4.18,73.51,"Indian/Maldives"],[27.72,85.32,"Asia/Kathmandu"],[41.3,69.24,"Asia/Tashkent"],[42.87,74.59,"Asia/Bishkek"],[38.56,68.77,"Asia/Dushanbe"],[37.96,58.33,"Asia/Ashgabat"],[4.89,114.94,"Asia/Brunei"],[13.76,100.5,"Asia/Bangkok"],[14.6,120.98,"Asia/Manila"],[39.9,116.41,"Asia/Shanghai"],[35.68,139.69,"Asia/Tokyo"],[-36.85,174.76,"Pacific/Auckland"],[11.59,43.15,"Africa/Djibouti"],[2.05,45.32,"Africa/Mogadishu"],[-11.7,43.25,"Indian/Comoro"],[9.03,38.74,"Africa/Addis_Ababa"],[15.33,38.93,"Africa/Asmara"],[14.69,-17.45,"Africa/Dakar"],[12.64,-8,"Africa/Bamako"],[9.64,-13.58,"Africa/Conakry"],[11.86,-15.58,"Africa/Bissau"],[8.48,-13.23,"Africa/Freetown"],[13.51,2.11,"Africa/Niamey"],[12.37,-1.52,"Africa/Ouagadougou"],[9.08,7.4,"Africa/Lagos"],[12.11,15.05,"Africa/Ndjamena"],[5.35,-4.03,"Africa/Abidjan"],[3.87,11.52,"Africa/Douala"],[0.39,9.45,"Africa/Libreville"],[6.13,1.22,"Africa/Lome"],[-1.29,36.82,"Africa/Nairobi"],[-6.79,39.21,"Africa/Dar_es_Salaam"],[0.35,32.58,"Africa/Kampala"],[-13.96,33.79,"Africa/Blantyre"],[-25.97,32.57,"Africa/Maputo"],[-20.16,57.5,"Indian/Mauritius"],[43.86,18.41,"Europe/Sarajevo"],[41.33,19.82,"Europe/Tirane"],[42.66,21.16,"Europe/Belgrade"],[41.99,21.43,"Europe/Skopje"],[41.39,2.17,"Europe/Madrid"],[41.9,12.5,"Europe/Rome"],[6.8,-58.16,"America/Guyana"],[5.85,-55.2,"America/Paramaribo"]];
 const pad=n=>String(n).padStart(2,'0');
 function parts(t,z){
  if(!zones.has(z))zones.set(z,new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
  return Object.fromEntries(zones.get(z).formatToParts(t).map(x=>[x.type,x.value]))
 }
 function iso(t,z){const p=parts(t,z);return p.year+'-'+p.month+'-'+p.day}
 function clock(t,z){if(!Number.isFinite(t))return '';const p=parts(t,z);return p.hour+':'+p.minute}
 function instant(d,time,z){
  let target=Date.parse(d+'T'+time+':00Z'),u=target;
  for(let j=0;j<3;j++)u+=target-Date.parse(iso(u,z)+'T'+clock(u,z)+':00Z');
  return iso(u,z)===d&&clock(u,z)===time?u:NaN
 }
 const place=p=>p.zone+'|'+(+p.lat).toFixed(2)+'|'+(+p.lon).toFixed(2);
 function base(d,p){
  const z=p.zone,k=[d,z,p.lat,p.lon].join('|');
  if(cache.has(k))return cache.get(k);
  const midnight=Date.parse(d+'T00:00Z'),obs=new Astro.Observer(+p.lat,+p.lon,0);
  const at=angle=>{
   const r=Astro.SearchAltitude('Sun',obs,1,new Date(midnight-p.lon*240000),.6,-angle);
   if(!r||iso(r.date,z)!==d)return NaN;
   return r.date.getTime()
  };
  let raw=at(17.8),f=Math.ceil(raw/minute)*minute,fe=at(6.1),rise=at(.833);
  let y=+d.slice(0,4),events=[Astro.Seasons(y-1).dec_solstice,...Object.values(Astro.Seasons(y)),Astro.Seasons(y+1).mar_equinox].map(o=>o.date.getTime());
  let slot=events.filter(x=>x<=(Number.isFinite(raw)?raw:instant(d,'05:00',z))).length-1;
  const auto=z==='Asia/Kuwait'&&p.lat>=28.5&&p.lat<=30.12&&p.lon>=46.5&&p.lon<=48.7||y===2027&&cities.some(([a,b,t])=>z===t&&Math.abs(a-p.lat)<.005&&Math.abs(b-p.lon)<.005);
  const result={f,fe,rise,auto,season:events[slot],events};
  if(cache.size>850)cache.clear();cache.set(k,result);return result
 }
 function read(d,p,state={}){
  const b=base(d,p),r=state?.sites?.[place(p)]||{},a=r[b.season],t=r[d],manual=!r.off||!b.auto;
  let f=Number.isFinite(b.f)?manual&&a?b.f+a.delta*minute:b.auto?b.f:NaN:t?instant(d,t,p.zone):NaN;
  if(!Number.isFinite(f)||iso(f,p.zone)!==d||clock(f,p.zone)>='12:00'||f>=b.rise)f=NaN;
  const wait=state?.wait??14,virtue=f+wait*minute;
  return {...b,raw:b.f,f,fo:f,imsak:f-10*minute,wait,virtue:virtue<b.fe?virtue:NaN}
 }
 return {base,read,clock,instant,place,iso}
})();

function solarDay(day,loc){
 const key=JSON.stringify(loc.dawn)+'|'+day+'|'+loc.lat+'|'+loc.lon+'|'+loc.zone;if(solCache.has(key))return solCache.get(key);
 const base=Date.parse(day+'T00:00:00Z'),y=+day.slice(0,4),g=TAU*(base-Date.UTC(y,0,1))/(Date.UTC(y+1,0,1)-Date.UTC(y,0,1)),sin=Math.sin,cos=Math.cos;
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
 const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.001480*sin(3*g);
 const lat=clamp(loc.lat,-89.999999,89.999999)*RAD;
 let transit=base+(720-4*loc.lon-eq)*M;
 // Date-line zones can place the longitude-based transit on a neighbouring UTC date.
 const civilNoon=localToUTC(day,12,loc.zone);transit+=Math.round((civilNoon-transit)/D)*D;
 const z=Math.tan(Math.abs(lat-dec)), aboveNoon=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)>0;
 const offset=alt=>{const q=(sin(alt*RAD)-sin(lat)*sin(dec))/(cos(lat)*cos(dec));return q>1+1e-10||q< -1-1e-10?NaN:240000*Math.acos(clamp(q,-1,1))/RAD};
 const am=dep=>transit-offset(-dep),pm=dep=>transit+offset(-dep);
 const position=t=>{const h=(t-transit)/240000*RAD,east=-cos(dec)*sin(h),north=cos(lat)*sin(dec)-sin(lat)*cos(dec)*cos(h),up=clamp(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(h),-1,1);return {az:mod(Math.atan2(east,north),TAU),up,alt:Math.asin(up),shadow:up>0?Math.hypot(east,north)/up:Infinity}};
 const shadow=(fraction)=>aboveNoon&&z>=0?transit+offset(Math.atan(1/(z+fraction))/RAD):NaN;
 function eastShadow(fraction){
  if(!aboveNoon||z<0)return NaN;if(fraction===0)return transit;
  let lo=0,hi=valid(offset(0))?offset(0)/240000*RAD:Math.PI;
  const val=h=>{const up=sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(h);return up>0?cos(dec)*sin(h)/up:Infinity};
  if(val(hi)<fraction)return NaN;
  for(let i=0;i<42;i++){let h=(lo+hi)/2;if(val(h)<fraction)lo=h;else hi=h}return transit+240000*(lo+hi)/2/RAD
 }
 let s={day,dec,lat,z,transit,position,shadow,eastShadow,aboveNoon,...Dawn.read(day,loc,loc.dawn),set:pm(.833),dh:aboveNoon?Math.round(transit/M)*M+2*M:NaN,mg:pm(.833)+15*M,me:pm(15),is:pm(15)};
 // Hemisphere/orientation follows the noon Sun. At exact zenith retain the previous day's decision.
 if(Math.abs(lat-dec)<1e-9&&aboveNoon){const prev=solarDay(shiftDate(day,-1),loc);s.dayNorth=prev.dayNorth}else s.dayNorth=dec>lat;
 if(solCache.size>400)solCache.clear();solCache.set(key,s);return s;
}
function schedule(day,loc,id='sistani'){
 const key=JSON.stringify(loc.dawn)+'|'+day+'|'+loc.lat+'|'+loc.lon+'|'+loc.zone+'|'+id;if(schedCache.has(key))return schedCache.get(key);
 if(id==='unified'){
  const base=schedule(day,loc,'sistani'),all=Object.keys(fiqhProfiles).filter(k=>k!=='unified').map(k=>schedule(day,loc,k));
  const rows=base.rows.map(([name,x,y,c],i)=>{const group=all.filter(a=>i!==2||a.g!==fiqhProfiles.khamenei),a=Math.max(...group.map(r=>r.rows[i][1])),b=Math.min(...group.map(r=>r.rows[i][2]));return [name,Math.ceil(a/M)*M,Math.floor(b/M)*M,c]});
  const r={...base,g:fiqhProfiles.unified,rows,nightPrayerStart:rows[5][1]};schedCache.set(key,r);return r
 }
 const g=getFiqh(id),s=solarDay(day,loc),n=solarDay(shiftDate(day,1),loc),nightEnd=g.night==='sunrise'?n.rise:n.f;
 const night=valid(s.set)&&valid(nightEnd)&&nightEnd>s.set?nightEnd-s.set:NaN;
 const third=s.set+night/3,mid=s.set+night/2,last=s.set+night*2/3,np=s.set+night*g.np;
 const at=x=>x===0?s.dh:Math.max(s.dh,(g.shadow==='east'?s.eastShadow:s.shadow)(x/7));
 const rows=[['الفجر',s.virtue,s.fe,'#9ddbf7'],['الظهر',s.dh,at(g.d),'#f3d36a'],['العصر',at(g.a),at(g.b),'#f5a65b'],['المغرب',s.mg,s.me,'#c9a2e8'],['العشاء',g.isha==='maghrib'?s.mg:s.is,third,'#a6b5ff'],['صلاة الليل',np,n.f,'#a6c8b6']];
 const out={s,n,g,third,mid,last,nightEnd,nightPrayerStart:np,rows};
 if(schedCache.size>500)schedCache.clear();schedCache.set(key,out);return out
}
function qiblaBearing(loc){const la=loc.lat*RAD,dl=(39.8262-loc.lon)*RAD,ka=21.4225*RAD;return mod(Math.atan2(Math.sin(dl),Math.cos(la)*Math.tan(ka)-Math.sin(la)*Math.cos(dl)),TAU)}
function stateAt(t,loc,id='sistani'){
 const date=localDate(t,loc.zone),a=schedule(date,loc,id),prev=schedule(shiftDate(date,-1),loc,id),n=schedule(shiftDate(date,1),loc,id);
 const s=a.s,p=s.position(t),day=p.alt>-.833*RAD,sunAbove=p.alt>0,shadowAz=mod(p.az+Math.PI,TAU);
 const q=qiblaBearing(loc),atKaaba=Math.hypot(loc.lat-21.4225,loc.lon-39.8262)<.000001;
 const shadowExists=sunAbove&&p.shadow>1e-7&&!atKaaba;
 const sunDelta=signed(q-p.az),shadowDelta=signed(q-shadowAz);
 const alignment=!shadowExists?'none':Math.abs(sunDelta)<=RAD?'sun':Math.abs(shadowDelta)<=RAD?'shadow':'none';
 const reverse=Math.abs(shadowDelta)>Math.PI/2,delta=signed(q+(reverse?Math.PI:0)-shadowAz);
 const guide={defined:shadowExists,reverse,delta,angle:Math.abs(delta)/RAD,shadowAz,qibla:q};
 const raw=sunAbove?(t<s.transit?p.shadow:s.aboveNoon&&s.z>=0?p.shadow-s.z:NaN):NaN,frac=valid(raw)?Math.max(0,Math.floor(raw*7+1e-9)):null;
 const active=[...prev.rows,...a.rows,...n.rows].filter(r=>valid(r[1])&&valid(r[2])&&t>=r[1]&&t<r[2]);
 const night=[prev,a].find(x=>valid(x.s.mg)&&valid(x.nightEnd)&&t>=x.s.mg&&t<x.nightEnd);
 const nightThird=night?(t<night.third?'الثلث الأول من الليل':t<night.last?'الثلث الثاني من الليل':'الثلث الثالث من الليل'):null;
 const midnight=!!night&&valid(night.mid)&&t>=night.mid&&t<night.mid+M;
 const adhan=[['الفجر',s.fo,'#9ddbf7'],['الظهرين',s.dh,'#f3d36a'],['العشاءين',s.mg,'#c9a2e8']].find(([,at])=>valid(at)&&t>=at&&t<at+5*M);
 let natural;
 if(valid(s.set)&&valid(s.mg)&&t>=s.set&&t<s.mg)natural='الغروب';
 else if(valid(s.rise)&&t>=s.rise&&t<s.rise+5*M)natural='الشروق';
 else if(valid(s.f)&&valid(s.rise)&&t>=s.f&&t<s.rise)natural='الفجر الصادق';
 else if(sunAbove)natural=t<s.transit?'قبل الزوال':t<s.transit+M?'بداية الزوال':'بعد الزوال';
 else if(midnight)natural='منتصف الليل الشرعي';
 else if(nightThird)natural=nightThird;
 else if(day&&valid(s.rise)&&Math.abs(t-s.rise)<5*M)natural='الشروق';
 else if(day&&valid(s.set)&&Math.abs(t-s.set)<5*M)natural='الغروب';
 else natural='الليل';
 const unavailable=!valid(s.rise)||!valid(s.set)||!valid(a.mid);
 return {t,loc,date,a,prev,n,s,p,day,sunAbove,shadowExists,q,guide,alignment,frac,active,natural,nightThird,midnight,adhan,unavailable,night,dayNorth:s.dayNorth};
}
// Mirror civil-time direction when the noon Sun is north of the observer.
// Morning labels always occupy the geographic east half, evening the west.
const timeDirection=st=>st.dayNorth?-1:1;
function angleAt(t,state){return hourAngle(localHour(t,state.loc.zone),state)}
function hourAngle(h,state){return mod(timeDirection(state)*(h-localHour(state.s.transit,state.loc.zone))*TAU/24+(state.dayNorth?0:Math.PI),TAU)}
const colors={dawn:'#74949b',morning:'#ab9a62',afternoon:'#bda35e',sunset:'#b77541',maghrib:'#925d70',night1:'#4e626e',night2:'#588579',night3:'#6eaa85'};
function bandColor(t,st){
 const s=st.s,[a,b]=[st.prev,st.a];
 if(valid(s.f)&&valid(s.rise)&&t>=s.f&&t<s.rise)return colors.dawn;
 if(valid(s.rise)&&valid(s.set)&&t>=s.rise&&t<s.set)return t<s.transit?colors.morning:colors.afternoon;
 if(valid(s.set)&&valid(s.mg)&&t>=s.set&&t<s.mg)return colors.sunset;
 if(valid(s.mg)&&valid(s.me)&&t>=s.mg&&t<s.me)return colors.maghrib;
 const n=[a,b].find(x=>valid(x.s.set)&&valid(x.nightEnd)&&t>=x.s.set&&t<x.nightEnd);
 if(n)return t<n.third?colors.night1:t<n.last?colors.night2:colors.night3;
 return s.position(t).alt>=-.833*RAD?(t<s.transit?colors.morning:colors.afternoon):colors.night2
}
