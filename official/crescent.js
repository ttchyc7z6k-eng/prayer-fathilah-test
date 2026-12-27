/* Crescent v20.1.2-dev public release. Uses Astronomy Engine (MIT).
   Metrics and scores are heuristic research indicators, not calibrated probabilities.
   Automatic month-start integration is not active; global map is astronomical only. */
(function(){
"use strict";
const A=window.Astronomy, DAY=86400000, RAD=Math.PI/180, MOON_KM=1737.4;
const C=["#39ef55","#25b746","#528347","#f1d34c","#e6a323","#ed792b","#df3030","#8b949e"];
const L=[["ممكن جدًا","Very possible"],["ممكن","Possible"],["ممكن بصعوبة","Difficult but possible"],["متعذر غالبًا","Usually unlikely"],["متعذر","Unlikely"],["متعذر جدًا","Extremely unlikely"],["مستحيل","Impossible (model)"],["غير قابل للتقييم","Unavailable"]];
const tr=(ar,en)=>prefs.lang==="en"?en:ar;
const n=x=>Number.isFinite(x)?Number(x.toFixed(2)).toLocaleString(prefs.lang==="en"?"en-GB":"ar-KW-u-nu-latn",{maximumFractionDigits:3}):"—";
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso=d=>new Date(d).toISOString().slice(0,10);
const lday=d=>new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(d));
const civil=d=>Date.parse(d+"T00:00:00Z");
const hd=t=>{let z=hijriText(t);return prefs.lang==="en"?z.replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)):z.replace(/[0-9]/g,c=>"٠١٢٣٤٥٦٧٨٩"[+c])};
const gd=d=>gregDate(d);
const clockOnly=t=>t==null?"—":new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW-u-nu-latn",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:prefs.clock==="12"}).format(new Date(t));
const dateFmt=t=>t==null?"—":gd(lday(t))+" "+clockOnly(t);
function metricColor(score){if(score==null||!Number.isFinite(score))return 7;if(score>=90)return 0;if(score>=75)return 1;if(score>=50)return 2;if(score>=35)return 3;if(score>=20)return 4;if(score>=1)return 5;return 6;}
function interpolate(x,arr){if(!Number.isFinite(x))return null;if(x<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++)if(x<=arr[i][0]){let [a,b]=arr[i-1],[c,d]=arr[i];return b+(d-b)*(x-a)/(c-a)}return arr[arr.length-1][1];}
function localEvent(body,obs,d,direction,localZone){let start=civil(d)-18*3600000, cursor=start;for(let i=0;i<3;i++){let r=A.SearchRiseSet(body,obs,direction,new Date(cursor),1.6);if(!r)return null;let ms=r.date.getTime(),local=localZone!=null?iso(ms+localZone*3600000):lday(ms);if(local===d)return ms;if(local>d)return null;cursor=ms+1000;}return null;}
function geo(t,obs){let when=new Date(t);let m=A.Equator(A.Body.Moon,when,obs,true,true),s=A.Equator(A.Body.Sun,when,obs,true,true);let mh=A.Horizon(when,obs,m.ra,m.dec,"normal"),sh=A.Horizon(when,obs,s.ra,s.dec,"normal");let m0=A.Horizon(when,obs,m.ra,m.dec,null),s0=A.Horizon(when,obs,s.ra,s.dec,null);return {m,mh,m0,sh,s0,elong:A.AngleBetween(m.vec,s.vec),arcv:m0.altitude-s0.altitude,daz:Math.abs(((mh.azimuth-sh.azimuth+540)%360)-180)};}
const cache=new Map();
function astro(d,lat,lon,quick,solarZone){let key=d+"/"+lat.toFixed(3)+"/"+lon.toFixed(3)+"/"+(quick?"q":"f")+"/"+(solarZone??"local");if(cache.has(key))return cache.get(key);
try{
 let ob=new A.Observer(lat,lon,0),sunset=localEvent(A.Body.Sun,ob,d,-1,solarZone),sunrise=quick?null:localEvent(A.Body.Sun,ob,d,1,solarZone);
 if(sunset===null)return null;
 let horizon=geo(sunset,ob),moonrise=quick?null:localEvent(A.Body.Moon,ob,d,1,solarZone);
 let moonset=localEvent(A.Body.Moon,ob,d,-1,solarZone);
 let after=A.SearchRiseSet(A.Body.Moon,ob,-1,new Date(sunset+1000),1.2);
 let prev=A.SearchRiseSet(A.Body.Moon,ob,-1,new Date(sunset-1000),-1.2);
 let ms=(horizon.mh.altitude>-0.3&&after)?after.date.getTime():prev?prev.date.getTime():null;
 let lag=ms==null?null:(ms-sunset)/60000;
 
 let best=sunset+(lag>0?4*lag/9*60000:0);
 let g=geo(best,ob),ill=A.Illumination(A.Body.Moon,new Date(best)),con=A.SearchMoonPhase(0,new Date(best),-35);
 let conjunction=con?con.date.getTime():null;
 let age=conjunction==null?null:(best-conjunction)/3600000;
 let apparentDiameter=2*Math.asin(clamp(MOON_KM/(g.m.dist*A.KM_PER_AU),0,1))/RAD*60;
 let width=apparentDiameter*ill.phase_fraction;
 let ageS=interpolate(age,[[0,0],[14.999,.9],[15,1],[18,20],[21,35],[24,50],[30,75],[36,90],[48,100]]);
 let lagS=interpolate(lag,[[-60,0],[0,0],[19.999,.9],[20,1],[29,20],[35,35],[40,50],[50,75],[60,90],[75,100]]);
 let widthS=interpolate(width,[[0,0],[.0999,.9],[.1,1],[.137,20],[.17,35],[.20,50],[.33,75],[.50,90],[.8,100]]);
 let arcvS=interpolate(g.arcv,[[-10,0],[3.999,.9],[4,1],[6,20],[8,35],[10,50],[12,75],[15,90],[20,100]]);
 let alt=horizon.mh.altitude,altS=interpolate(alt,[[-10,0],[0,0],[3,19],[5,20],[7,35],[9,50],[12,75],[15,90],[20,100]]);
 let sc=[widthS,arcvS,lagS,ageS,altS],weights=[.25,.25,.20,.20,.10],mean=sc.reduce((v,x,i)=>v+weights[i]*(x??0),0),min=Math.min(...sc.map(x=>x??0));
 let f=.60*mean+.40*min;
 let ageCap=age<15?.9:age<18?19:age<21?49:age<24?89:100;
 let lagCap=lag==null?0:lag<=0?0:lag<20?.9:lag<29?19:lag<35?49:lag<40?89:100;
 let widthCap=width<.1?.9:width<.137?19:width<.17?49:width<.20?89:100;
 let altCap=alt<0?(horizon.mh.altitude<-0.3?0:19):alt<3?19:alt<5?49:alt<7?89:100;
 let gridR=[4,6,8,10,12,15],gridW=[.137,.3,.5,.8],mat=[[.9,5,19,49],[5,19,49,89],[19,49,89,100],[49,89,100,100],[89,100,100,100],[100,100,100,100]];
 function axis(z,arr){let k=0;while(k<arr.length-2&&z>arr[k+1])k++;return [k,clamp((z-arr[k])/(arr[k+1]-arr[k]),0,1)]}
 let [ai,at]=axis(g.arcv,gridR),[wi,wt]=axis(width,gridW),p=mat[ai],q=mat[ai+1];
 let joint=(p[wi]*(1-wt)+p[wi+1]*wt)*(1-at)+(q[wi]*(1-wt)+q[wi+1]*wt)*at;
 if(g.arcv<4)joint=Math.min(joint,.9);
 f=Math.max(0,Math.min(f,ageCap,lagCap,widthCap,altCap,joint));
 if(g.elong<7)f=0;
 let result={d,lat,lon,sunset,sunrise,moonrise,moonset,lag,best,conjunction,age,width,illumination:ill.phase_fraction*100,phase:A.MoonPhase(new Date(sunset)),g,horizon,alt,astro:clamp(f,0,100),parts:{age:ageS,lag:lagS,width:widthS,arcv:arcvS,alt:altS},limits:{ageCap,lagCap,widthCap,altCap,joint}};
 cache.set(key,result);return result;
}catch(e){console.warn("Crescent astronomy",e);return null}}
let cfg={useWeather:true,monthWeather:true,monthChoice:"sighting",manual:{}};
try{cfg={...cfg,...JSON.parse(localStorage.getItem("official_crescentSettings")||"{}")}}catch(e){}
if('usePrayerLocation' in cfg||'lat' in cfg||'lon' in cfg){
 delete cfg.usePrayerLocation;delete cfg.lat;delete cfg.lon;
 try{persist()}catch(e){}
}
let currentMode=true;
let date=lday(Date.now()),pane="details",weather=null,weatherBusy=false,mapExpanded=false;
function observation(d,lat,lon,quick=false,solarZone){
 let o=astro(d,lat,lon,quick,solarZone);
 if(!currentMode||d!==lday(Date.now()))return o?{...o,observation:true}:o;
 try{
 let t=Math.floor(Date.now()/60000)*60000,ob=new A.Observer(lat,lon,0),g=geo(t,ob),ill=A.Illumination(A.Body.Moon,new Date(t)),con=A.SearchMoonPhase(0,new Date(t),-35),radius=Math.asin(MOON_KM/(g.m.dist*A.KM_PER_AU))/RAD,width=radius*120*ill.phase_fraction,alt=g.mh.altitude,age=con?(t-con.date.getTime())/3600000:null;
 let widthS=interpolate(width,[[0,0],[.0999,.9],[.1,1],[.137,20],[.17,35],[.2,50],[.33,75],[.5,90],[.8,100]]),altS=interpolate(alt,[[0,0],[3,19],[5,49],[7,89],[15,100]]),ageS=interpolate(age,[[0,0],[15,1],[18,20],[21,35],[24,50],[30,75],[36,90],[48,100]]),arcvS=interpolate(g.arcv,[[0,0],[4,1],[6,20],[8,35],[10,50],[12,75],[15,90],[20,100]]);
 let below=alt+radius<=0, f=below||g.elong<7?0:Math.min(widthS,altS,g.sh.altitude>0?interpolate(width,[[0,0],[.5,1],[3,35],[15,75],[30,100]]):100);
 return {...o,d,lat,lon,best:t,optimal:o?.best,conjunction:con?.date.getTime()??null,age,width,illumination:ill.phase_fraction*100,phase:A.MoonPhase(new Date(t)),g,horizon:g,alt,astro:f,below,current:true,parts:{...o?.parts,age:ageS,width:widthS,arcv:arcvS,alt:altS},limits:o?.limits||{}};
 }catch(e){return null}
}
function coords(){return {lat:prefs.lat,lon:prefs.lon}}
function persist(){localStorage.setItem("official_crescentSettings",JSON.stringify(cfg));window.kitabanPush?.queueSync()}
function savedMonth(d){return fastDate(civil(d)+offsetOn(civil(d))*DAY)}
function monthStart(d){let v=civil(d),month=savedMonth(d).m;for(let j=0;j<32&&savedMonth(iso(v-DAY)).m===month;j++)v-=DAY;return iso(v)}
function daysInMonth(d){let day=civil(monthStart(d)),month=savedMonth(d).m,count=0;while(count<32&&savedMonth(iso(day+count*DAY)).m===month)count++;return count}
function phaseGraphic(phase,large){let r=large?42:17,x=r+3,k=Math.cos(phase*RAD),wax=phase<180,ellipse=Math.max(.05,r*Math.abs(k));return '<svg viewBox="0 0 '+(2*x)+' '+(2*x)+'" width="'+(large?104:39)+'" height="'+(large?104:39)+'" aria-hidden="true"><circle cx="'+x+'" cy="'+x+'" r="'+r+'" fill="#35444c" stroke="#89969b"/><path d="M'+x+' '+(x-r)+' A'+r+' '+r+' 0 0 '+(wax?1:0)+' '+x+' '+(x+r)+' A'+ellipse+' '+r+' 0 0 '+(wax?(k>0?0:1):(k>0?1:0))+' '+x+' '+(x-r)+'Z" fill="#f5e4bf"/></svg>'}
function icon(which,v,o){let color="#e9d3a6",p=Number.isFinite(v)?v:0,rr=13;switch(which){
 case "age":return '<svg viewBox="0 0 110 55"><path d="M8 37H100" stroke="'+color+'" stroke-width="2"/><path d="M8 32V42M55 32V42M100 32V42" stroke="'+color+'"/><circle cx="'+(8+clamp(p,0,48)/48*92)+'" cy="37" r="5" fill="'+color+'"/><text x="55" y="17" text-anchor="middle" fill="'+color+'" font-size="11">'+n(p)+' h</text></svg>';
 case "lag":return '<svg viewBox="0 0 110 55"><path d="M8 39H103" stroke="#6c7c89" stroke-width="7"/><path d="M8 39H'+(8+clamp(p,0,80)/80*95)+'" stroke="#e7c76e" stroke-width="7"/><circle cx="10" cy="19" r="7" fill="#ffcd6e"/><path d="M11 27V34" stroke="#ffcd6e"/><path d="M101 27V42" stroke="'+color+'"/><path d="M93 17a8 8 0 1 1 16 0" stroke="'+color+'" fill="none"/></svg>';
 case "elong":case "arcv":case "alt":if(o)return art(which,v,o);return '<svg viewBox="0 0 110 55"><path d="M7 44H103" stroke="#a4b3b9"/><circle cx="28" cy="42" r="7" fill="#ffca63"/><circle cx="80" cy="'+(42-clamp(p,0,20)*1.5)+'" r="6" fill="'+color+'"/><path d="M28 42L80 '+(42-clamp(p,0,20)*1.5)+'" stroke="'+color+'" stroke-dasharray="3 2"/><path d="M51 41A22 22 0 0 0 47 31" stroke="#78d4be" fill="none"/></svg>';
 case "daz":return '<svg viewBox="0 0 110 55"><circle cx="55" cy="27" r="24" stroke="'+color+'" fill="none"/><path d="M55 6V49M34 27H76" stroke="#6b7f8d"/><path d="M55 27L76 18M55 27L'+(55+19*Math.cos(p*RAD))+' '+(27-19*Math.sin(p*RAD))+'" stroke="#e9ce94" stroke-width="3"/></svg>';
 case "illumination":case "width":return '<svg viewBox="0 0 110 55"><circle cx="55" cy="27" r="21" fill="#3f4f57" stroke="#9daab2"/><path d="M55 6A21 21 0 0 1 55 48A'+Math.max(.1,21*(1-2*clamp(p,0,100)/100))+' 21 0 0 1 55 6Z" fill="'+color+'"/><path d="M86 11V45" stroke="#c9a96d" stroke-dasharray="3 2"/></svg>';
 case "cloud":return '<svg viewBox="0 0 110 55"><path d="M18 37Q8 29 17 22Q19 14 30 16Q40 5 50 18Q66 12 68 26Q80 37 66 40H25Z" fill="#91a2af" opacity="'+(0.3+.006*clamp(p,0,100))+'"/><path d="M55 25Q69 10 83 23" fill="none" stroke="'+color+'" stroke-width="2"/></svg>';
 case "visibility":return '<svg viewBox="0 0 110 55"><path d="M10 42L28 20L45 42L63 14L93 42" fill="none" stroke="'+color+'" stroke-width="2" opacity="'+(0.2+.8*clamp(p,0,10)/10)+'"/><path d="M4 46H105" stroke="#8ca1aa"/><path d="M9 13H103M9 24H103M9 35H103" stroke="#a9b6bd" opacity=".35"/></svg>';
 default:return ""}}
function scoreDescription(score){let c=metricColor(score);return '<span class="crescentStatus" style="background:'+C[c]+';color:'+"#102c36"+';display:inline-flex;align-items:center;justify-content:center;min-height:2.5em;width:100%;max-width:230px;box-sizing:border-box;font-size:inherit">'+tr(...L[c])+'</span>'}
const defs=[
["age","عمر الهلال","Moon age","ساعة","h","الفترة منذ الاقتران المركزي للقمر والشمس حتى أفضل وقت للرصد.","Hours since geocentric conjunction at optimal local viewing time."],
["lag","مدة المكث","Moon lag","دقيقة","min","الفرق بين غروب الشمس وغروب القمر.","Time between local sunset and moonset."],
["elong","الاستطالة","Elongation","درجة","°","الزاوية الحقيقية بين اتجاهي القمر والشمس من موقع الرصد.","Topocentric angular separation of Moon and Sun."],
["illumination","نسبة الإضاءة","Illumination","%","%","النسبة المضاءة من قرص القمر، ويحسب عرض الهلال مستقلاً.","Fraction of the lunar disc illuminated by the Sun."],
["width","عرض الهلال","Crescent width","دقيقة قوسية","arcmin","القطر الظاهري للقمر مضروبًا في الجزء المضيء.","Apparent lunar diameter multiplied by illuminated fraction."],
["arcv","فرق الارتفاع","ARCV","درجة","°","فرق ارتفاع القمر والشمس الحقيقيين عند أفضل وقت للرصد.","Topocentric true Moon altitude minus true Sun altitude at viewing time."],
["alt","ارتفاع الهلال","Moon altitude","درجة","°","ارتفاع مركز القمر الظاهري عند غروب الشمس.","Apparent altitude of the Moon's centre at local sunset."],
["daz","فرق السمت","DAZ","درجة","°","الفرق بين اتجاهي سمت القمر والشمس.","Azimuth separation between Moon and Sun."],
["cloud","الغطاء السحابي","Cloud cover","%","%","نسبة الغطاء السحابي المتوقعة وقت الرصد.","Forecast cloud coverage around the observation time."],
["visibility","الرؤية الأفقية","Horizontal visibility","كم","km","مدى الرؤية الأفقية بوصفه قرينة تقريبية لصفاء الجو.","Forecast surface visibility, only a proxy for sky transparency."]
];
function weatherScore(cloud,vis,width=0){
 let cs=cloud===0?100:interpolate(cloud,[[0,89],[20,75],[40,50],[60,35],[80,20],[100,1]]);
 let vs=interpolate(vis,[[0,0],[.1,1],[.5,20],[1,35],[3,50],[5,75],[7,90],[10,100]]);
 let vc=vs;
 let wc=cloud>80?52-(cloud-80)*47/20:cloud>0?89:100;
 let relief=interpolate(width,[[.5,0],[1,.25],[1.5,.5],[2,.75],[3,1]])*clamp((vis-1)/9,0,1);vc+=(100-vc)*relief;vs+=(100-vs)*relief;return clamp(Math.min(cs*.6+vs*.4,vc,wc),0,100)}
function nearNewMonth(d){let h=savedMonth(d),len=daysInMonth(d);return h.d<=2||h.d>=len-1}
const WEATHER_LIFETIME=10800000;
let forecast=new Map(),weatherPending=new Map(),weatherFailure=new Map(),weatherSeq=0;
try{for(let [k,v] of JSON.parse(localStorage.getItem("official_crescentForecastV1")||"[]"))if(v?.data?.time?.length&&Date.now()-v.saved<WEATHER_LIFETIME)forecast.set(k,v)}catch(e){}
function forecastKey(o){return o.lat.toFixed(2)+"/"+o.lon.toFixed(2)}
function cachedWeather(o){
 if(!o||!Number.isFinite(o.best))return null;
 let v=forecast.get(forecastKey(o));if(!v||Date.now()-v.saved>=WEATHER_LIFETIME||!v.data?.time?.length)return null;
 let arr=v.data,i=arr.time.reduce((k,t,j)=>Math.abs(t*1000-o.best)<Math.abs(arr.time[k]*1000-o.best)?j:k,0);
 if(Math.abs(arr.time[i]*1000-o.best)>5400000)return null;
 let cloud=arr.cloud_cover?.[i],vis=arr.visibility?.[i];if(!Number.isFinite(cloud)||!Number.isFinite(vis))return null;
 let visibility=vis/1000;return {cloud,visibility,score:weatherScore(cloud,visibility,(o.current||o.observation)?o.width:0),at:arr.time[i]*1000};
}
async function getForecast(o){
 if(!o||!Number.isFinite(o.best))return null;
 let now=Date.now(),key=forecastKey(o),cached=cachedWeather(o);if(cached)return cached;
 if(o.best<now-5*DAY||o.best>now+16*DAY)return null;
 if(weatherPending.has(key)){await weatherPending.get(key);return cachedWeather(o)}
 if(now-(weatherFailure.get(key)||0)<30000)return null;
 let task=(async()=>{try{
 let url="https://api.open-meteo.com/v1/forecast?latitude="+encodeURIComponent(o.lat)+"&longitude="+encodeURIComponent(o.lon)+"&hourly=cloud_cover,visibility&past_days=5&forecast_days=16&timezone=UTC&timeformat=unixtime";
 let response=await fetch(url,{cache:"no-store"});if(!response.ok)throw Error(response.status);
 let arr=(await response.json()).hourly;
 if(!Array.isArray(arr?.time)||!Array.isArray(arr?.cloud_cover)||!Array.isArray(arr?.visibility)||!arr.time.length)throw Error("No hourly weather");
 forecast.set(key,{saved:Date.now(),data:{time:arr.time,cloud_cover:arr.cloud_cover,visibility:arr.visibility}});
 weatherFailure.delete(key);for(let [k,v] of forecast)if(Date.now()-v.saved>=WEATHER_LIFETIME)forecast.delete(k);
 try{localStorage.setItem("official_crescentForecastV1",JSON.stringify([...forecast].slice(-16)))}catch(e){}
 }catch(e){weatherFailure.set(key,Date.now());console.info("Crescent weather not available",e)}})().finally(()=>weatherPending.delete(key));
 weatherPending.set(key,task);await task;return cachedWeather(o);
}
async function requestWeather(o){
 let seq=++weatherSeq,d=date,key=o&&forecastKey(o);weather=null;weatherBusy=!!o;
 if(!o)return;
 let data=await getForecast(o);if(seq!==weatherSeq||date!==d||page!==5)return;
 let c=coords();if(forecastKey(c)!==key)return;
 weather=data;weatherBusy=false;render();
}
function monthTarget(){let c=coords(),start=civil(monthStart(date)),choices=[29,30].map(k=>{let d=iso(start+(k-1)*DAY);return {d,o:astro(d,c.lat,c.lon,false)}});return (choices.find(z=>z.o&&z.o.conjunction!=null&&z.o.conjunction<z.o.sunset&&z.o.lag>0)||choices[1]).o}
function monthWeatherNote(o){if(Number.isFinite(o?.best)){let available=iso(civil(lday(o.best))-15*DAY);if(available>lday(Date.now()))return tr("بيانات الطقس غير متاحة حتى ","Weather data unavailable until ")+gd(available)}return tr("بيانات الطقس غير متاحة حالياً","Weather data currently unavailable")}
function updateMonthWeather(fetchNow=false){let box=document.getElementById("crescentMonthSightingScore"),note=document.getElementById("crescentMonthWeatherNote");if(!box||!note)return;let o=monthTarget(),use=cfg.monthWeather!==false,w=cachedWeather(o),score=o?(use&&w?Math.min(o.astro*w.score/100,w.cloud>0?89:100):o.astro):null;box.textContent=score==null?"—":Math.round(score)+"%";box.style.color=C[metricColor(score)];note.hidden=!(use&&!w);let msg=note.querySelector("div");if(msg)msg.textContent=monthWeatherNote(o);if(fetchNow&&use&&o&&!w)getForecast(o).then(()=>{if(page===5&&document.getElementById("crescentMonthSightingScore")&&monthTarget()?.best===o.best)updateMonthWeather(false)})}
function present(o){return o?{
 age:o.age,lag:o.lag,elong:o.g.elong,illumination:o.illumination,width:o.width,arcv:o.g.arcv,alt:o.alt,daz:o.g.daz,
 cloud:weather?.cloud??null,visibility:weather?.visibility??null
}:{}}
function rawScoreFor(o,key){if(!o)return null;if(["age","lag","width","arcv","alt"].includes(key))return o.parts[key];if(key==="elong")return o.g.elong<7?0:80;if(key==="illumination")return o.parts.width;if(key==="cloud")return weather?.cloud===undefined?null:weather.cloud===0?100:interpolate(weather.cloud,[[0,89],[20,75],[40,50],[60,35],[80,20],[100,1]]);if(key==="visibility")return weather==null?null:interpolate(weather.visibility,[[0,0],[.1,1],[.5,20],[1,35],[3,50],[5,75],[7,90],[10,100]]);return null}

const scales={age:[0,15,18,21,24,30,36,48],lag:[0,20,29,35,40,50,60,75],width:[0,.1,.137,.17,.2,.33,.5,.8],arcv:[0,4,6,8,10,12,15,20],alt:[0,3,5,7,9,12,15,20],visibility:[0,.1,.5,1,3,5,7,10],cloud:[0,20,40,60,80,100],elong:[0,7,20]};
function scoreFor(o,k){if(!o)return null;let v=present(o)[k],a=limitsFor(k,o);if(k==="daz"||!Number.isFinite(v))return null;if(k==="cloud")return v===0?100:v<=20?80:v<=40?60:v<=60?40:v<=80?25:10;if(k==="elong")return v<7?0:80;if(k==="illumination")return scoreFor(o,"width");if(!a)return rawScoreFor(o,k);let i=0;while(i<a.length-2&&v>=a[i+1])i++;return [0,10,25,40,60,80,95][i]}
function metricDefinition(d,o){if(o.current){if(d[0]==="alt")return tr("ارتفاع مركز القمر الظاهري فوق الأفق في الوقت الحالي.","Current apparent altitude of the Moon’s centre.");if(d[0]==="arcv")return tr("فرق ارتفاع القمر والشمس الحقيقيين في الوقت الحالي؛ القيمة السالبة تعني أن الشمس أعلى من القمر.","Current true Moon altitude minus Sun altitude; negative means the Sun is higher.");if(d[0]==="age")return tr("الفترة منذ الاقتران المركزي حتى الوقت الحالي.","Time since geocentric conjunction until now.")}return tr(d[5],d[6])}
function limitsFor(k,o){return k==="illumination"?scales.width.map(x=>100*x/(o.width/(o.illumination/100)||30)):scales[k]}
function art(k,v,o){
const gold="#e7d6ac",white="#fff",sun=(x,y,r=18)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffc05c"/>',moon=(x,y,r=20,w=.22)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#344852" stroke="#81929a"/><path d="M'+x+' '+(y-r)+' A'+r+' '+r+' 0 0 0 '+x+' '+(y+r)+' A'+Math.max(.1,r*(1-w))+' '+r+' 0 0 1 '+x+' '+(y-r)+'" fill="'+gold+'"/>',line=(x,y,X,Y,d=false)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+gold+'" stroke-width="1.5" '+(d?'stroke-dasharray="5 4"':'')+' fill="none"/>',t=(x,y,a,size=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+white+'" font-size="'+size+'">'+escape(a)+'</text>';
let b='',h=190,p=Number.isFinite(v)?v:0;
if(k==="age"){b=sun(280,65)+moon(280,65,15,.01)+moon(55,65,23)+line(78,65,255,65,true)+'<circle cx="170" cy="65" r="24" fill="#203842" stroke="'+gold+'"/>'+line(170,65,170,48)+line(170,65,182,72)+t(280,110,tr("الاقتران","Conjunction"))+t(55,110,tr("وقت الرصد","Viewing time"))+t(170,150,n(v)+" "+tr("ساعة","h"),23)}
if(k==="lag"){let mx=100+clamp(((o.horizon.mh.azimuth-o.horizon.sh.azimuth+540)%360)-180,-35,35)*3;let my=140-clamp(o.alt,-10,25)*4;b=sun(100,140,31)+moon(mx,my,16)+line(mx,my+16,mx-18,140,true)+line(mx+8,my+16,mx-10,140,true)+'<rect y="140" width="340" height="50" fill="#0b222b"/>'+line(0,140,340,140)+t(100,165,tr("غروب الشمس","Sunset"))+t(260,92,n(v)+" "+tr("دقيقة","min"),19)+t(260,114,tr("مدة المكث","Moon lag"))}
if(k==="elong"){b=sun(65,35,24)+moon(275,35,24)+line(65,35,170,160,true)+line(275,35,170,160,true)+'<path d="M137 121 Q170 98 203 121" fill="none" stroke="'+gold+'"/>'+t(170,95,n(v)+"°",23)+t(170,182,tr("الراصد","Observer"))}
if(k==="width"){b=moon(130,85,75,.25)+'<path d="M55 85H74 M55 77V93 M74 77V93 M60 81L55 85L60 89 M69 81L74 85L69 89" stroke="#ed792b" stroke-width="2" fill="none"/>'+line(74,85,245,85,true)+t(265,70,n(v)+"′",22)+t(265,108,tr("السماكة","Width"))}
if(k==="illumination"){[.2,.4,.7,1.1,1.7,2.5].forEach((a,i)=>{b+=moon(30+i*56,65,23,a/8)+t(30+i*56,105,a+"%")});b+=t(170,150,n(v)+"%",23)}
if(k==="arcv"){let scale=65/Math.max(20,Math.abs(o.g.s0.altitude),Math.abs(o.g.m0.altitude)),sy=110-o.g.s0.altitude*scale,my=110-o.g.m0.altitude*scale,mx=100+clamp(((o.g.mh.azimuth-o.g.sh.azimuth+540)%360)-180,-30,30)*2;b=line(0,110,340,110)+sun(100,sy,12)+moon(mx,my,10)+line(100,sy,210,sy,true)+line(mx,my,210,my,true)+line(210,sy,210,my)+t(270,(sy+my)/2,n(v)+"°",21)+t(290,105,tr("الأفق","Horizon"))}
if(k==="alt"){let y=145-clamp(p,-10,25)*4,mx=230+clamp(((o.horizon.mh.azimuth-o.horizon.sh.azimuth+540)%360)-180,-30,30)*2;b=sun(230,o.current?145-clamp(o.g.sh.altitude,-10,25)*4:145,15)+moon(mx,y,12)+line(0,145,340,145)+line(30,145,mx,y,true)+'<path d="M85 145 Q85 132 80 125" fill="none" stroke="'+gold+'"/>'+t(115,120,n(v)+"°",21)+t(30,170,tr("الراصد","Observer"))}
if(k==="daz"){let x=170,y=90,pt=a=>[x+65*Math.sin(a*RAD),y-65*Math.cos(a*RAD)];let a=pt(o.g.sh.azimuth),m=pt(o.g.mh.azimuth);b='<circle cx="170" cy="90" r="70" fill="none" stroke="'+gold+'"/>'+line(x,y,...a)+line(x,y,...m)+sun(...a,9)+moon(...m,9)+t(170,12,tr("شمال","N"))+t(170,180,tr("جنوب","S"))+t(260,95,tr("شرق","E"))+t(80,95,tr("غرب","W"))+t(170,112,n(v)+"°",18)}
if(k==="cloud"||k==="visibility"){let arr=k==="cloud"?[0,20,40,60,80,100]:[.1,.5,1,3,5,10];arr.forEach((a,i)=>{let x=5+i%3*112,y=5+Math.floor(i/3)*90;b+='<g transform="translate('+x+' '+y+')"><rect width="106" height="65" rx="6" fill="#456474"/>';if(k==="cloud"){b+=moon(53,28,19);for(let j=0;j<i;j++)b+='<g fill="#b3c0c7" transform="translate('+(8+j*12)+' '+(35-j*5)+')"><circle cx="12" cy="8" r="9"/><circle cx="24" cy="4" r="12"/><rect x="8" y="7" width="35" height="13" rx="6"/></g>'}else b+='<path d="M0 55L25 17L50 49L78 23L106 55V65H0Z" fill="#253e48"/><rect width="106" height="65" fill="#d0d4d2" opacity="'+(.85-i*.16)+'"/>';b+=t(53,81,a+(k==="cloud"?"%":tr(" كم"," km")))+'</g>'})}
return '<svg viewBox="0 0 340 '+h+'" width="100%" role="img" style="background:#102c36;border-radius:10px">'+b+'</svg>'}
function band(k,v,o){let a=limitsFor(k,o);if(!a)return '';let colors=k==="cloud"?[C[1],C[2],C[3],C[4],C[5]]:k==="elong"?[C[6],C[1]]:C.slice(0,7).reverse();let lo=a[0],hi=a[a.length-1],x=z=>12+316*clamp((z-lo)/(hi-lo),0,1);let b=a.slice(0,-1).map((z,i)=>'<rect x="'+x(z)+'" y="24" width="'+(x(a[i+1])-x(z))+'" height="17" fill="'+colors[i]+'"/>').join('');if(Number.isFinite(v))b+='<path d="M'+x(v)+' 23l-6 -10h12Z" fill="#fff"/>';b+=a.map((z,i)=>'<text x="'+x(z)+'" y="'+(i%2?69:54)+'" text-anchor="middle" fill="#fff" font-size="10">'+n(z)+'</text>').join('');return '<svg viewBox="0 0 340 76" width="100%" style="background:#102c36;border-radius:8px">'+b+'</svg>'}
function thresholdTable(k,o){let a=limitsFor(k,o);if(!a)return '';let colors=k==="cloud"?[1,2,3,4,5]:k==="elong"?[6,1]:[6,5,4,3,2,1,0];return '<table style="width:100%;table-layout:fixed;border-collapse:collapse">'+(k==="cloud"?'<tr><td>0%</td><td><span class="crescentStatus" style="background:'+C[0]+';color:#102c36;width:100%;display:inline-flex;justify-content:center;min-height:2.5em;align-items:center">'+tr(...L[0])+'</span></td></tr>':"")+a.slice(0,-1).map((z,i)=>'<tr><td style="padding:8px;border-bottom:1px solid #82919a55">'+n(z)+' – '+(i===a.length-2&&k!=="cloud"?tr("فأكثر","+"):n(a[i+1]))+'</td><td style="padding:5px"><span class="crescentStatus" style="background:'+C[colors[i]]+';display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:2.5em;box-sizing:border-box;color:'+([2,6].includes(colors[i])?"white":"#102c36")+'">'+tr(...L[colors[i]])+'</span></td></tr>').join('')+'</table>'}
let detailKey=null,returnScroll=0;
function metricScreen(o,k){let d=defs.find(a=>a[0]===k),v=present(o)[k],s=scoreFor(o,k);return '<h2 style="color:#c9a96d">'+tr(d[1],d[2])+'</h2><p>'+metricDefinition(d,o)+'</p>'+art(k,v,o)+'<div style="display:flex;align-items:center;gap:12px;margin:15px 0"><div style="flex:1;text-align:center;font-size:32px;font-weight:bold;color:'+C[k==="daz"?7:metricColor(s)]+'!important">'+n(v)+' <small style="font-size:14px">'+tr(d[3],d[4])+'</small></div><div style="flex:1;text-align:center;font-size:20px">'+(k==="daz"?'<span class="crescentStatus" style="background:#8b949e">'+tr("عامل مساعد","Supporting factor")+'</span>':scoreDescription(s))+'</div></div>'+band(k,v,o)+thresholdTable(k,o)+'<p><a href="https://aa.usno.navy.mil/faq/crescent" target="_blank" rel="noopener">'+tr("مرجع فلكي: رؤية الهلال","Astronomical reference: crescent visibility")+'</a></p>'}

function card(o,d){let key=d[0],v=present(o)[key],score=scoreFor(o,key),col=metricColor(score);if(key==="daz")col=7;
 return '<button class="crescentMetricCard" onclick="crescentExplain(\''+key+'\')"><span>'+tr(d[1],d[2])+'</span><span class="crescentIcon">'+art(key,v,o)+'</span><strong style="color:'+C[col]+'!important">'+n(v)+' <small>'+tr(d[3],d[4])+'</small></strong><span class="crescentStatus" style="background:'+C[col]+'">'+tr(...L[col])+'</span></button>'}
function explain(key){let d=defs.find(a=>a[0]===key),o=astro(date,coords().lat,coords().lon,false);if(!d||!o)return;let v=present(o)[key],s=scoreFor(o,key);document.getElementById("crescentExplanation").innerHTML='<button style="pointer-events:auto;width:auto;min-width:0;padding:5px 10px;font-size:12px;border:1px solid var(--gold);background:var(--panel)" onclick="crescentExplain(null)">'+tr("إغلاق الشرح","Close")+'</button><h3>'+tr(d[1],d[2])+'</h3>'+icon(key,v)+'<p>'+tr(d[5],d[6])+'</p><p>'+tr("القيمة المحسوبة","Calculated value")+': <b>'+n(v)+'</b> '+tr(d[3],d[4])+'</p>'+scoreDescription(s)+'<p><small>'+tr("الحدود اللونية من نموذج التطبيق المعتمد، وهي مؤشرات وليست أدلة قاطعة على الرؤية. تحتاج الأرقام القياسية إلى مراجعة وثائقها قبل عرضها.","Color thresholds belong to the app model and are not proof of visibility. Historical record references await verification before publication.")+'</small></p>';document.getElementById("crescentExplanation").hidden=false}
function diagram(o){
if(!o)return "";const g=o.g,S=g.sh,M=g.mh,delta=((M.azimuth-S.azimuth+540)%360)-180,altS=g.s0.altitude,altM=g.m0.altitude;
const col=["#ff8d63","#56dcff","#e3a0ff","#ffe052","#ffad35","#ffffff","#7aef82"],H=210,scale=Math.min(44,112/Math.max(.1,altM,altS),65/Math.max(.1,-altM,-altS)),dx=Math.abs(delta)<.001?0:Math.sign(delta)*clamp(Math.abs(delta)*20,90,120),sx=160-dx/2,mx=160+dx/2,sy=H-altS*scale,my=H-altM*scale;
const txt=(x,y,v,c="#fff",size=12)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="middle">'+escape(v)+'</text>';
const line=(x,y,X,Y,c,d=false)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="1.5" '+(d?'stroke-dasharray="4 4"':'')+' fill="none"/>';
const arrow=(x,y,Y,c)=>line(x,y,x,Y,c)+'<path d="M'+(x-4)+' '+(y+Math.sign(Y-y)*6)+'L'+x+' '+y+'L'+(x+4)+' '+(y+Math.sign(Y-y)*6)+' M'+(x-4)+' '+(Y-Math.sign(Y-y)*6)+'L'+x+' '+Y+'L'+(x+4)+' '+(Y-Math.sign(Y-y)*6)+'" stroke="'+c+'" fill="none"/>';
const sun=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffbd48"/>';
// Bright limb direction projected onto local tangent plane, north/up toward zenith.
const da=delta*RAD,ma=M.altitude*RAD,sa=S.altitude*RAD,ex=-Math.cos(sa)*Math.sin(da),ey=Math.sin(sa)*Math.cos(ma)-Math.cos(sa)*Math.sin(ma)*Math.cos(da),angle=Math.atan2(-ey,ex)/RAD;
const moon=(x,y,r,rot)=>'<g transform="translate('+x+' '+y+') rotate('+rot+')"><circle r="'+r+'" fill="#344b58" stroke="#a4b4bd"/><path d="M0 '+(-r)+' A'+r+' '+r+' 0 0 1 0 '+r+' A'+Math.max(.001,r*Math.abs(1-2*o.illumination/100)-(o.illumination>0&&o.illumination<5?0.8:0))+' '+r+' 0 0 '+(o.illumination<50?0:1)+' 0 '+(-r)+'Z" fill="#f7e6b9"/></g>';
const svg=(body,h)=>'<svg viewBox="0 0 360 '+h+'" width="100%" style="background:#102c36;border-radius:8px">'+body+'</svg>';
const hij=hd(civil(date)).replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)),greg=gd(date),time=(o.current||o.lag>0)?clockOnly(o.best):tr("غير متاح","Unavailable");
// Reserve date and ARCV lanes; select label positions clear of diagram segments.
const segments=[[sx,sy,mx,my],[mx,my,mx,H],[sx,sy,sx,H],[mx,my,280,my],[sx,sy,280,sy],[280,my,280,sy],[8,H,352,H]];
const occupied=[[5,4,125,79],[mx-19,my-19,mx+19,my+19],[sx-14,sy-14,sx+14,sy+14],[290,80,356,205]];
function dist(x,y,l){let [a,b,c,d]=l,dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a-t*dx,y-b-t*dy)}
function label(v,c,x,y,size=12){let w=Math.max(28,String(v).length*size*.63),h=size+5,best=null;for(let Y=85;Y<=290;Y+=5)for(let X=24;X<=270;X+=5){let R=[X-w/2,Y-h,X+w/2,Y+4];if(R[0]<4||R[2]>278||occupied.some(q=>R[0]<q[2]+3&&R[2]>q[0]-3&&R[1]<q[3]+3&&R[3]>q[1]-3))continue;let hit=false;for(let xx=R[0];xx<=R[2]+1;xx+=4)for(let yy=R[1];yy<=R[3]+1;yy+=4)if(segments.some(l=>dist(xx,yy,l)<5))hit=true;if(hit)continue;let score=Math.hypot(X-x,Y-y);if(!best||score<best.score)best={X,Y,R,score}}if(!best)return txt(x,y,v,c,size);occupied.push(best.R);return txt(best.X,best.Y,v,c,size)}
let b='<rect width="360" height="210" rx="8" fill="#253c50"/>'+txt(65,18,hij,"#fff",10)+txt(65,33,greg,"#fff",10)+txt(65,48,tr("أفضل وقت للرصد","Optimal viewing"),"#fff",10)+txt(65,66,time,"#fff",15)+line(8,H,352,H,"#c9a96d")+txt(28,H-7,tr("الأفق","Horizon"),"#fff",10)+line(sx,sy,mx,my,col[3],true)+arrow(mx,my,H,col[1])+arrow(sx,sy,H,col[0])+line(mx,my,280,my,col[2],true)+line(sx,sy,280,sy,col[2],true)+arrow(280,my,sy,col[2])+txt(320,151,"ARCV",col[2],12)+txt(320,168,n(g.arcv)+"°",col[2],14)+sun(sx,sy,12)+moon(mx,my,17,angle)+label(tr("القمر","Moon"),"#fff",mx,my-25,11)+label(tr("الشمس","Sun"),"#fff",sx,sy+25,11)+label(n(altM)+"°",col[1],mx+(mx<sx?-34:34),(my+H)/2,12)+label(n(altS)+"°",col[0],sx+(sx<mx?-34:34),(sy+H)/2,12)+label(tr("البعد الزاوي","Elongation"),col[3],(sx+mx)/2,Math.min(sy,my)+35,10)+label(n(g.elong)+"°",col[3],(sx+mx)/2,Math.min(sy,my)+52,13);
let e=sun(117,35,16)+moon(243,35,16,180)+line(117,35,180,165,col[3],true)+line(243,35,180,165,col[3],true)+'<path d="M157 118 A52 52 0 0 1 203 118" stroke="'+col[3]+'" stroke-width="2" fill="none"/>'+txt(180,103,n(g.elong)+"°",col[3],20)+txt(180,186,tr("الراصد","Observer"))+txt(117,65,tr("الشمس","Sun"))+txt(243,65,tr("القمر","Moon"));
const pt=(a,r)=>[180+r*Math.sin(a*RAD),135-r*Math.cos(a*RAD)];let p=pt(S.azimuth,98),q=pt(M.azimuth,98),u=pt(S.azimuth,54),v=pt(M.azimuth,54);
let c='<circle cx="180" cy="135" r="99" fill="#193440" stroke="#c9ad78"/>';for(let a=0;a<360;a+=5)c+=line(...pt(a,a%30===0?87:94),...pt(a,99),"#91a6b1");c+=line(180,36,180,234,"#607782",true)+line(81,135,279,135,"#607782",true)+txt(180,19,tr("شمال","N"))+txt(180,251,tr("جنوب","S"))+txt(310,139,tr("شرق","E"))+txt(50,139,tr("غرب","W"))+line(180,135,...p,col[4])+line(180,135,...q,col[5])+'<path d="M'+u.join(" ")+' A54 54 0 0 '+(delta>=0?1:0)+' '+v.join(" ")+'" stroke="'+col[6]+'" stroke-width="3" fill="none"/>'+sun(...p,6)+moon(...q,6,angle)+txt(180,125,tr("الراصد","Observer"))+txt(180,210,"DAZ "+n(g.daz)+"°",col[6],15)+txt(85,272,tr("سمت الشمس","Sun azimuth")+" "+n(S.azimuth)+"°",col[4])+txt(265,272,tr("سمت القمر","Moon azimuth")+" "+n(M.azimuth)+"°",col[5]);
let rows=[[tr("التاريخ الهجري","Hijri date"),hij],[tr("التاريخ الميلادي","Gregorian date"),greg],[tr("أفضل وقت للرصد","Optimal viewing"),time],[tr("ارتفاع الشمس","Sun altitude"),n(altS)+"°",col[0]],[tr("ارتفاع القمر","Moon altitude"),n(altM)+"°",col[1]],["ARCV",n(g.arcv)+"°",col[2]],[tr("البعد الزاوي (الاستطالة)","True elongation"),n(g.elong)+"°",col[3]],[tr("سمت الشمس","Sun azimuth"),n(S.azimuth)+"°",col[4]],[tr("سمت القمر","Moon azimuth"),n(M.azimuth)+"°",col[5]],["DAZ",n(g.daz)+"°",col[6]],[tr("عرض الهلال","Width"),n(o.width)+"′"],[tr("نسبة الإضاءة","Illumination"),n(o.illumination)+"%"],[tr("اتجاه قرني الهلال","Cusp axis"),n(((angle+90)%180+180)%180)+"°"],[tr("عمر الهلال","Age"),n(o.age)+" h"],[tr("مدة المكث","Lag"),n(o.lag)+" min"],[tr("الغطاء السحابي","Cloud cover"),n(weather?.cloud)+"%"],[tr("الرؤية الأفقية","Horizontal visibility"),n(weather?.visibility)+" km"]];
return svg(b,305)+'<p>'+tr("الارتفاعات الحقيقية دون الانكسار؛ الرسم مكبر توضيحيًا. عند عدم توفر وقت للرصد تُعرض مواضع الغروب.","True altitudes without refraction; diagram exaggerated. Sunset positions shown if no viewing time exists.")+'</p><h3>'+tr("البعد الزاوي الحقيقي (الاستطالة)","True angular separation")+'</h3>'+svg(e,195)+'<p>'+tr("الزاوية مكبرة توضيحيًا.","Angle exaggerated for clarity.")+'</p><h3>'+tr("السمت والاتجاه بالنسبة إلى الراصد","Azimuth and observer direction")+'</h3>'+svg(c,285)+'<table style="width:100%;table-layout:fixed;border-collapse:collapse;background:#102c36">'+rows.map((a,i)=>'<tr style="background:'+(i%2?"#1b3741":"#102c36")+';color:'+(a[2]||"#fff")+'"><td style="padding:9px">'+escape(a[0])+'</td><td style="padding:9px;text-align:center" dir="ltr">'+escape(a[1])+'</td></tr>').join("")+'</table>';
}
function mapPanel(){return '<div dir="ltr" style="position:relative"><canvas id="crescentWorld" style="width:100%;aspect-ratio:2/1;background:#50565b;touch-action:none;border-radius:8px"></canvas><div style="position:absolute;right:8px;top:8px;display:grid;gap:4px"><button onclick="crescentMap(1)">+</button><button onclick="crescentMap(-1)">−</button><button onclick="crescentMap(0)">⌖</button></div></div><div id="crescentMapScale" dir="ltr" style="position:relative;margin-top:15px;padding-top:16px"><div id="crescentMapPointer" aria-label="Visibility position" style="display:none;position:absolute;top:0;left:0;transform:translateX(-50%);width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:11px solid white;filter:drop-shadow(0 1px 2px #102c36)"></div><div dir="ltr" style="display:flex">'+C.slice(0,7).reverse().map((c,i)=>'<div style="flex:1;text-align:center;font-size:10px"><div style="height:14px;background:'+c+'"></div>'+["0–&lt;1","1–&lt;20","20–&lt;35","35–&lt;50","50–&lt;75","75–&lt;90","90–100"][i]+'</div>').join("")+'</div></div><p style="text-align:center">'+tr("نسبة إمكانية الرؤية الفلكية (%)","Astronomical visibility (%)")+'</p><div id="crescentMapScore" aria-live="polite" style="text-align:center;margin:10px 0 3px;font-size:29px;font-weight:700;line-height:1.25" dir="ltr">—%</div><div id="crescentMapCoordinates" style="text-align:center;font-size:12px;opacity:.9" dir="ltr"></div><p id="crescentMapProgress"></p><div dir="ltr" style="display:flex;align-items:center;justify-content:space-between"><button onclick="crescentStep('+(prefs.lang==='en'?-1:1)+')">‹</button><span dir="ltr">'+gd(date)+'</span><button onclick="crescentStep('+(prefs.lang==='en'?1:-1)+')">›</button></div><div id="crescentMapResult"></div><p>'+tr("التقييم الفلكي فقط؛ التوقيت الشمسي المحلي تقريبي. الرمادي: غير متاح أو لم يحسب بعد.","Astronomical only; approximate local solar time. Grey: unavailable or pending.")+'</p>'}
let mapZoom=1,mapLat=0,mapLon=0,mapRun=0,mapOpacity=45,mapData=null,mapFrame=null,mapSelected=null;
const mapRanges=[0,1,20,35,50,75,90,100];
function mapDisplayScore(o,point){
 const score=Number.isFinite(o?.astro)?clamp(o.astro,0,100):null;
 const label=document.getElementById("crescentMapScore"),pointer=document.getElementById("crescentMapPointer"),place=document.getElementById("crescentMapCoordinates");
 if(label){label.textContent=score===null?"—%":n(score)+"%";label.style.color=score===null?C[7]:C[metricColor(score)]}
 if(pointer){if(score===null)pointer.style.display="none";else{let i=score>=100?6:Math.max(0,mapRanges.findIndex((v,k)=>k<7&&score>=v&&score<mapRanges[k+1]));let ratio=clamp((score-mapRanges[i])/(mapRanges[i+1]-mapRanges[i]),0,1);pointer.style.left=(100*(i+ratio)/7)+"%";pointer.style.display="block"}}
 if(place)place.textContent=point?n(Math.abs(point.lat))+"° "+(point.lat>=0?"N":"S")+" · "+n(Math.abs(point.lon))+"° "+(point.lon>=0?"E":"W"):"";
}
const mapLoad=()=>mapData?Promise.resolve(mapData):fetch("vendor/world-map.json").then(r=>{if(!r.ok)throw Error("Map data");return r.json()}).then(j=>mapData=j);
function mapDraw(){let f=mapFrame;if(!f||!f.cv.isConnected)return;let {cv,ctx,left,top,span,grid,cols,rows,step}=f,W=cv.width,H=cv.height,project=(lon,lat)=>[(lon-left)/span*W,(top-lat)/span*W];ctx.fillStyle="#50565b";ctx.fillRect(0,0,W,H);
function paths(feature){ctx.beginPath();for(let p of feature.g)for(let ring of p)for(let shift of [-360,0,360]){ring.forEach((v,i)=>{let [x,y]=project(v[0]+shift,v[1]);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.closePath()}}
for(let feature of mapData||[]){paths(feature);ctx.fillStyle="#c6c8ca";ctx.fill("evenodd")}
if(grid){let layer=f.layer,lc=layer.getContext("2d"),im=lc.createImageData(layer.width,layer.height),lw=layer.width,lh=layer.height;for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){let gx=x/(lw-1)*(cols-1),gy=y/(lh-1)*(rows-1),ix=Math.min(cols-2,Math.floor(gx)),iy=Math.min(rows-2,Math.floor(gy)),u=gx-ix,v=gy-iy,a=grid[iy*cols+ix],b=grid[iy*cols+ix+1],c=grid[(iy+1)*cols+ix],d=grid[(iy+1)*cols+ix+1];if(![a,b,c,d].every(Number.isFinite))continue;let val=(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v,hex=C[metricColor(val)],k=(y*lw+x)*4;im.data[k]=parseInt(hex.slice(1,3),16);im.data[k+1]=parseInt(hex.slice(3,5),16);im.data[k+2]=parseInt(hex.slice(5,7),16);im.data[k+3]=255}lc.putImageData(im,0,0);ctx.globalAlpha=1-mapOpacity/100;ctx.drawImage(layer,0,0,W,H);ctx.globalAlpha=1}
ctx.strokeStyle="#353b40";ctx.lineWidth=Math.max(1,W/1000);for(let feature of mapData||[]){paths(feature);ctx.stroke()}
ctx.font=Math.round(W/65)+"px sans-serif";ctx.textAlign="center";ctx.lineJoin="round";let used=[];for(let feature of mapData||[]){if(!feature.p.every(Number.isFinite))continue;let lon=feature.p[0];while(lon<left)lon+=360;let [x,y]=project(lon,feature.p[1]),label=tr(feature.a,feature.n),w=ctx.measureText(label).width;if(x<w/2||x>W-w/2||y<12||y>H-12||used.some(q=>Math.abs(x-q.x)<(w+q.w)/2+8&&Math.abs(y-q.y)<W/48))continue;used.push({x,y,w});ctx.strokeStyle="#f4f4f4";ctx.lineWidth=3;ctx.strokeText(label,x,y);ctx.fillStyle="#20272b";ctx.fillText(label,x,y)}
function pin(c,color,label){let lon=c.lon;while(lon<left)lon+=360;let [x,y]=project(lon,c.lat);if(x<0||x>W||y<0||y>H)return;let r=W/90;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-r,y-r*1.5);ctx.arc(x,y-r*1.7,r,Math.PI*.85,Math.PI*.15);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y-r*1.7,r*.3,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#152a34";ctx.lineWidth=4;ctx.strokeText(label,x,y-r*3);ctx.fillText(label,x,y-r*3)}
pin(mapSelected||coords(),"#e33131",mapSelected?tr("الموقع المحدد","Selected point"):tr("موقع الرصد","Observation site"))}
window.crescentMap=async function(z){let cv=document.getElementById("crescentWorld");if(!cv)return;let run=++mapRun;if(z===0){mapZoom=1;mapLat=0;mapLon=0;mapSelected=null;mapDisplayScore(astro(date,coords().lat,coords().lon,false,coords().lon/15),coords());let el=document.getElementById("crescentMapResult");if(el)el.innerHTML=""}else if(z!==null){if(mapZoom===1&&z>0){let c=mapSelected||coords();mapLat=c.lat;mapLon=c.lon}mapZoom=clamp(mapZoom*2**z,1,32)}let progress=document.getElementById("crescentMapProgress");if(z!==0&&mapSelected)mapDisplayScore(astro(date,mapSelected.lat,mapSelected.lon,false,mapSelected.lon/15),mapSelected);if(z!==0&&!mapSelected)mapDisplayScore(astro(date,coords().lat,coords().lon,false,coords().lon/15),coords());try{await mapLoad()}catch(e){if(progress)progress.textContent=tr("تعذر تحميل الخريطة الجغرافية","Geographic map failed to load");return}if(run!==mapRun||!cv.isConnected)return;let W=Math.max(720,Math.min(1800,Math.round(cv.clientWidth*(window.devicePixelRatio||1))));cv.width=W;cv.height=W/2;let span=360/mapZoom,top=clamp(mapLat+span/4,-90+span/2,90),left=mapLon-span/2,step=mapZoom>=8?.25:1,cols=Math.ceil(span/step)+1,rows=Math.ceil(span/2/step)+1,grid=new Float32Array(cols*rows);grid.fill(NaN);let layer=document.createElement("canvas");layer.width=W;layer.height=W/2;mapFrame={cv,ctx:cv.getContext("2d"),left,top,span,step,cols,rows,grid,layer};let d=date,i=0;mapDraw();let start=null;cv.onpointerdown=e=>{start={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)};cv.onpointerup=e=>{if(!start)return;let dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.hypot(dx,dy)>8){mapLon-=dx/cv.clientWidth*span;mapLat=clamp(mapLat+dy/cv.clientHeight*span/2,-90,90);crescentMap(null)}else crescentMapPoint(e)};function batch(){if(run!==mapRun||!cv.isConnected)return;let end=performance.now()+18;do{let x=i%cols,y=Math.floor(i/cols),lat=clamp(top-y/(rows-1)*span/2,-89.9,89.9),lon=((left+x/(cols-1)*span+540)%360)-180,o=astro(d,lat,lon,true,lon/15);if(Number.isFinite(o?.astro))grid[i]=o.astro;i++}while(i<grid.length&&performance.now()<end);if(progress)progress.textContent=Math.round(i/grid.length*100)+"%";if(i<grid.length){if(i%500<20)mapDraw();setTimeout(batch,0)}else{mapDraw();if(progress)progress.textContent=""}}batch()};
window.crescentMapPoint=function(e){let f=mapFrame;if(!f)return;let b=f.cv.getBoundingClientRect(),lon=((f.left+(e.clientX-b.left)/b.width*f.span+540)%360)-180,lat=clamp(f.top-(e.clientY-b.top)/b.height*f.span/2,-89.9,89.9);mapSelected={lat,lon};mapDraw();let o=astro(date,lat,lon,false,lon/15),el=document.getElementById("crescentMapResult");mapDisplayScore(o,mapSelected);if(!o){el.textContent=tr("غير قابل للتقييم","Unavailable");return}el.innerHTML=defs.map(d=>'<p>'+tr(d[1],d[2])+': '+n(["cloud","visibility"].includes(d[0])?null:present(o)[d[0]])+' '+tr(d[3],d[4])+'</p>').join("")};
function legendPanel(){let colors=C;return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch">'+colors.map((c,i)=>'<div dir="ltr" style="display:flex;align-items:center;justify-content:center;font-weight:bold;min-height:52px;color:'+c+'">'+["90–100%","75–&lt;90%","50–&lt;75%","35–&lt;50%","20–&lt;35%","1–&lt;20%","0–&lt;1%","—"][i]+'</div><div style="display:flex;align-items:center;justify-content:center;text-align:center;min-height:52px;border-radius:8px;background:'+c+';color:'+"#102c36"+'">'+tr(...L[i])+'</div>').join("")+'</div>'}
function calculationSummary(){
 const weights=[["عرض الهلال","Crescent width",25],["فرق الارتفاع","ARCV",25],["المكث","Lag",20],["العمر","Age",20],["الارتفاع","Altitude",10],["الاستطالة والإضاءة وفرق السمت","Elongation, illumination and DAZ",0]];
 const eq=(lines)=>'<div dir="ltr" style="text-align:center;font-family:Georgia,serif;font-size:clamp(12px,2.8vw,17px);line-height:1.85;overflow-wrap:anywhere">'+lines.map(x=>'<div>'+x+'</div>').join("")+'</div>';
 return '<h3>'+tr("الأوزان الفلكية","Astronomical weights")+'</h3><table style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:4px">'+[0,3].map(i=>'<tr>'+weights.slice(i,i+3).map(x=>'<td style="background:#82919a18;padding:7px 3px;text-align:center;vertical-align:middle;font-size:12px!important;line-height:1.35"><div>'+tr(x[0],x[1])+'</div><strong dir="ltr" style="display:block;color:var(--gold);font-size:19px;margin-top:5px">'+x[2]+'%</strong></td>').join("")+'</tr>').join("")+'</table><h3>'+tr("معادلات التقييم الفلكي","Astronomical equations")+'</h3>'+eq(['t<sub>b</sub> = t<sub>s</sub> + (4/9) max(L,0) × 60','A = (t<sub>b</sub> − t<sub>c</sub>)/3600','W = (10800/π) × 2 arcsin(R<sub>m</sub>/d<sub>m</sub>) × k','S(x) = S<sub>i</sub> + (S<sub>i+1</sub> − S<sub>i</sub>)(x−x<sub>i</sub>)/(x<sub>i+1</sub>−x<sub>i</sub>)','M = 0.25S<sub>W</sub> + 0.25S<sub>ARCV</sub> + 0.20S<sub>L</sub> + 0.20S<sub>A</sub> + 0.10S<sub>h</sub>','F<sub>0</sub> = 0.60M + 0.40 min(S<sub>W</sub>, S<sub>ARCV</sub>, S<sub>L</sub>, S<sub>A</sub>, S<sub>h</sub>)','J = (1−u)[(1−v)J<sub>00</sub>+vJ<sub>01</sub>] + u[(1−v)J<sub>10</sub>+vJ<sub>11</sub>]','F = max(0, min(F<sub>0</sub>, C<sub>A</sub>, C<sub>L</sub>, C<sub>W</sub>, C<sub>h</sub>, J))','E &lt; 7° ⇒ F = 0'])+'<h3>'+tr("معادلات تأثير الطقس","Weather equations")+'</h3>'+eq(['T<sub>0</sub> = 0.60S<sub>cloud</sub> + 0.40S<sub>vis</sub>','T = max(0, min(T<sub>0</sub>, C<sub>cloud</sub>, C<sub>vis</sub>, 100))'])+'<h3>'+tr("معادلة التقييم النهائي","Final score")+'</h3>'+eq(['P = min(F × T / 100, C<sub>overall</sub>)','C<sub>overall</sub> = 89 (cloud &gt; 0), 100 (cloud = 0)','P = F (T unavailable / disabled)'])+'<h3>'+tr("تخفيف القيود الجوية للرصد","Observation weather relief")+'</h3>'+eq(['r(W): (0.5,0), (1,0.25), (1.5,0.5), (2,0.75), (3,1)','R = r(W) × max(0,min(1,(V−1)/9))','C′ = C + (100−C)R','S′ = S + (100−S)R','h + lunar radius ≤ 0 ⇒ F = 0'])+'<hr style="border:0;border-top:1px solid #82919a44;margin:16px 0 12px"><p>'+tr("نسب إمكانية الرؤية تقديرية وليست قطعية، إلا أنها توفر مؤشرًا استدلاليًا جيدًا على إمكانية رؤية الهلال. وتظل الرؤية الفعلية متأثرة بعوامل عدة، من أهمها موقع الراصد، وصفاء الأجواء، ومدى التلوث الضوئي، وحدّة البصر، وخبرة الراصد في الاستهلال.","Visibility scores are estimates, not certainties. They provide a useful indication of crescent visibility. Actual sighting depends on observer location, atmospheric clarity, light pollution, visual acuity and crescent-observation experience.")+'</p>';
}
function sections(o){
 let r=[],add=(ar,en,body)=>r.push('<details class="crescentAccordion"><summary>'+tr(ar,en)+'</summary><div>'+body+'</div></details>');
 const times=[["شروق الشمس","Sunrise",o.sunrise],["غروب الشمس","Sunset",o.sunset],["شروق القمر","Moonrise",o.moonrise],["غروب القمر","Moonset",o.moonset],["أفضل وقت للرصد","Optimal viewing",o.lag>0?(o.current?o.optimal:o.best):null],["الاقتران","Conjunction",o.conjunction]];
 function skySymbol(i){
  if(i>3)return "";
  const sun=i<2;
  const body=sun?'<circle cx="11" cy="12" r="5" fill="currentColor"/><path d="M11 2v2m0 16v2M1 12h2m16 0h2M4 5l1.5 1.5m11 11L18 19M4 19l1.5-1.5m11-11L18 5"/>':'<path fill="currentColor" d="M13 3A9 9 0 1 0 20 16A10 10 0 0 1 13 3Z"/>';
  return '<svg aria-hidden="true" viewBox="0 0 34 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="color:'+(sun?'var(--gold)':'#a9dcfa')+'">'+body+'<path d="'+(i%2?'M28 5v14m-4-4 4 4 4-4':'M28 19V5m-4 4 4-4 4 4')+'"/></svg>';
 }
 add("المواقيت الفلكية","Astronomical times",'<div class="skyTimes"><h3>'+hd(civil(date))+'</h3><p dir="ltr">'+gd(date)+'</p><table style="width:100%;table-layout:fixed;border-collapse:collapse">'+times.map((a,i)=>'<tr style="background:'+(i%2?"#82919a22":"transparent")+';color:'+(i===4?"#c9a96d":"inherit")+'"><td style="padding:10px 5px;white-space:normal"><span class="skyName">'+skySymbol(i)+tr(a[0],a[1])+'</span></td><td style="padding:10px 5px;line-height:1.6;white-space:normal;overflow-wrap:anywhere;text-align:end">'+(i===5&&a[2]!=null?'<div>'+hd(civil(lday(a[2])))+'</div><div dir="ltr">'+gd(lday(a[2]))+'</div>':"")+'<span dir="ltr">'+clockOnly(a[2])+'</span></td></tr>').join("")+'</table><p>'+tr("مدة المكث","Moon lag")+': '+n(o.lag)+' '+tr("دقيقة","min")+'</p></div>');
 add("موقع القمر والشمس بالنسبة إلى الأفق","Moon and Sun against the horizon",diagram(o));
 add("معايير إمكانية الرؤية العشرة","Ten visibility criteria",'<div class="crescentCards">'+defs.map(d=>card(o,d)).join('')+'</div><div id="crescentExplanation" hidden></div>');
 add("خريطة الرؤية العالمية","Global astronomical visibility map",mapPanel());

 add("تعديل بداية الشهر الهجري","Adjust Hijri month start",monthSettings(o));
 add("دلالات ألوان التقييم الرئيسي والفلكي لإمكانية رؤية هلال بداية الشهر","Colour meanings for overall and astronomical new-month crescent visibility",legendPanel()+calculationSummary());
 add("إعدادات الاستهلال","Crescent settings",settings());
 return r.join('')
}
function monthSettings(o){
 const c=coords(),start=civil(monthStart(date)),days=[29,30],candidates=days.map(k=>({d:iso(start+(k-1)*DAY),next:iso(start+k*DAY)})).map(x=>({...x,o:astro(x.d,c.lat,c.lon,false)}));
 const astronomical=candidates.find(x=>x.o&&x.o.conjunction!=null&&x.o.conjunction<x.o.sunset&&x.o.lag>0);
 const target=astronomical||candidates[1],v=target.o;
 const use=cfg.monthWeather!==false,w=cachedWeather(v);
 const score=v?(use&&w?Math.min(v.astro*w.score/100,w.cloud>0?89:100):v.astro):null;
 const names=[["astronomical","التعديل بالحساب الفلكي","Astronomical adjustment"],["sighting","التعديل بحسب الرؤية","Sighting adjustment"],["office","بحسب موقع مكتب السيستاني","Sistani office website"],["manual","تعديل يدوي","Manual adjustment"]];
 let monthNames=prefs.lang==="en"?["Muharram","Safar","Rabi I","Rabi II","Jumada I","Jumada II","Rajab","Sha'ban","Ramadan","Shawwal","Dhu al-Qadah","Dhu al-Hijjah"]:["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];let cur=savedMonth(date),m=cur.m%12+1,y=Number(new Intl.DateTimeFormat("en-GB-u-ca-islamic-civil-nu-latn",{timeZone:"UTC",year:"numeric"}).formatToParts(new Date(civil(date)+offsetOn(civil(date))*DAY)).find(p=>p.type==="year").value)+(cur.m===12?1:0); const nextHijri="1 "+monthNames[m-1]+" "+y+tr(" هـ"," AH");
 const dateBlock=x=>{if(!x)return '<div style="color:'+C[7]+';flex:1;display:flex;justify-content:center;align-items:center">'+tr("لم يحدد بعد","Not determined yet")+'</div>';return '<b>'+new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW",{weekday:"long",timeZone:"UTC"}).format(new Date(civil(x.next)))+'</b><div style="color:var(--gold);font-weight:bold">'+nextHijri+'</div><div dir="ltr">'+gd(x.next)+'</div>'};
 return '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">'+names.map(([key,ar,en])=>'<div style="border:1px solid '+(cfg.monthChoice===key?'var(--gold)':'#82919a66')+';border-radius:10px;padding:9px;min-width:0;box-sizing:border-box;min-height:175px;display:flex;flex-direction:column;justify-content:space-between;text-align:center;gap:8px"><label style="display:flex;align-items:center;gap:5px"><input type="radio" name="crescentMethod" value="'+key+'" '+(cfg.monthChoice===key?"checked":"")+' onchange="crescentSetChoice(this.value);renderCrescentMonthChoice()"><b style="flex:1">'+tr(ar,en)+'</b></label>'+(key==="astronomical"?dateBlock(astronomical):key==="sighting"?'<strong id="crescentMonthSightingScore" dir="ltr" style="font-size:30px;color:'+C[metricColor(score)]+'">'+(score==null?"—":Math.round(score)+"%")+'</strong><div id="crescentMonthWeatherNote" '+(use&&!w?"":"hidden")+' style="font-size:12px;line-height:1.5">'+tr("تقييم فلكي فقط","Astronomical assessment only")+'<div style="opacity:.75">'+monthWeatherNote(v)+'</div></div><label><input type="checkbox" '+(use?"checked":"")+' onchange="crescentMonthWeather(this.checked)">'+tr("اعتبار حالة الطقس","Include weather")+'</label>':key==="office"?dateBlock(null):'<div style="color:var(--gold);font-weight:bold">'+nextHijri+'</div><span class="gregPicker"><span class="gregPickerText" dir="ltr">'+gd(target.next)+'</span><input onchange="syncGregorianPicker(this)" id="crescentManualDate" type="date" style="width:100%;max-width:100%;box-sizing:border-box;min-width:0;font-size:clamp(11px,2.3vw,15px);padding:6px 2px" min="'+candidates[0].next+'" max="'+candidates[1].next+'" value="'+target.next+'"></span><button onclick="crescentManualApply()">'+tr("اعتماد التاريخ","Set date")+'</button>')+'</div>').join("")+'</div>';
}
window.renderCrescentMonthChoice=()=>{document.querySelectorAll('input[name="crescentMethod"]').forEach(e=>{e.closest("label").parentElement.style.borderColor=e.checked?"var(--gold)":"#82919a66"})};
window.crescentMonthWeather=x=>{cfg.monthWeather=x;persist();updateMonthWeather(true)};
function placeButton(){return '<button class="moonPlace" style="border:1px solid #c9a96d;flex:1;min-width:0;overflow-wrap:anywhere" onclick="showPlace()"><svg aria-hidden="true" style="vertical-align:middle;width:16px;height:19px;color:var(--gold)" viewBox="0 0 20 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M10 22Q2 14 2 10a8 8 0 1 1 16 0Q18 14 10 22Z"/><circle cx="10" cy="10" r="3"/></svg> <span>'+escape(placeName())+'</span></button>'}
function settings(){return '<p>'+tr("الموقع المشترك للمواقيت والاستهلال","Shared prayer and crescent location")+'</p>'+placeButton()+'<p><label><input type="checkbox" '+(cfg.useWeather?"checked":"")+' onchange="crescentSetWeather(this.checked)">'+tr("اعتبار حالة الطقس","Include weather")+'</label></p><button onclick="crescentReset()">'+tr("استعادة الافتراضي","Restore defaults")+'</button>'}
window.crescentMode=x=>{if(date!==lday(Date.now())){currentMode=false;render();return}currentMode=x;weather=null;let c=coords(),o=observation(date,c.lat,c.lon);render();requestWeather(o)};
function modeSwitch(o){
 if(date!==lday(Date.now())){
  const text=tr("الرصد وقت الغروب","Evening observation");
  const note=o.lag>0?tr("أفضل وقت للرصد","Optimal viewing time")+' <bdi dir="ltr">'+clockOnly(o.best)+'</bdi>':tr("لا يوجد وقت للرصد بعد الغروب","No viewing time after sunset");
  return '<div class="eveningOnly" style="text-align:center;margin:8px 0 10px"><div style="font-size:15px;font-weight:650;color:var(--gold)">'+text+'</div><div style="font-size:13px;color:#ed792b;margin-top:5px">'+note+'</div></div>'
 }
 return '<div dir="ltr" style="direction:ltr!important;display:flex;flex-direction:row!important;align-items:center;justify-content:center;gap:8px;margin:8px 0;font-size:13px"><span>'+tr("الرصد وقت الغروب","Evening observation")+'</span><button type="button" role="switch" aria-checked="'+currentMode+'" aria-label="'+tr("الرصد حاليًا","Observe now")+'" onclick="crescentMode('+(!currentMode)+')" style="display:block;position:relative;direction:ltr!important;width:46px!important;min-width:46px!important;max-width:46px!important;height:24px!important;min-height:24px!important;padding:0!important;margin:0!important;border:0!important;border-radius:12px!important;background:#168bff!important;touch-action:manipulation"><span style="position:absolute;top:3px;left:'+(currentMode?25:3)+'px;width:18px;height:18px;border-radius:50%;background:#fff;pointer-events:none"></span></button><span>'+tr("الرصد حاليًا","Observe now")+'</span></div><p style="text-align:center;color:#ed792b;font-size:13px;margin:4px 0 10px">'+(currentMode?tr("جميع الحسابات وفق الوضع الحالي للقمر","All calculations reflect the current Moon position"):tr("جميع الحسابات عند أفضل وقت للرصد","All calculations at optimal viewing time")+' ('+(o.lag>0?clockOnly(o.best):"—")+')')+'</p>'}
// Observation screen only. Heuristic index, not a measured probability.
// Leave conjunction, thin crescents and monthly sighting calculations unchanged.
function brightMoon(o){
 // For sunset mode the displayed phase can refer to sunset rather than the observation.
 const phase=o.current?o.phase:A.MoonPhase(new Date(o.best));
 return phase>=90&&phase<=270
}
function moonObservationScore(o,w){
 if(!w)return o.astro;
 const old=Math.min(o.astro*w.score/100,w.cloud>0?89:100);
 if(![o.width,o.age,w.cloud].every(Number.isFinite)||o.age<=72||o.width<=3||o.below||old<=0)return old;
 // Proposed linear scale in arcminutes. Cloud amount proxies coverage, not opacity.
 const halfDisc=o.illumination>0?50*o.width/o.illumination:Infinity;
 const widthWeight=brightMoon(o)?1:clamp((o.width-3)/Math.max(.1,halfDisc-3),0,1);
 const cloudLimit=clamp((95-w.cloud)/15,0,1);
 const relief=.95*widthWeight*cloudLimit;
 return clamp(old+(o.astro-old)*relief,0,o.astro)
}
// Shared display score; does not change the astronomical or month-start models.
function observationDisplayScore(o,w){
 if(!cfg.useWeather||!w)return o.astro;
 const score=moonObservationScore(o,w);
 return brightMoon(o)?Math.round(score):score;
}
function calendarDisplayScore(o){
 return observationDisplayScore(o,cfg.useWeather?cachedWeather({...o,observation:true}):null);
}
function refreshCalendarWeather(){
 if(page!==5||pane!=="calendar"||!cfg.useWeather)return;
 const c=coords(),month=monthStart(date),key=locationKey(),start=civil(month),len=daysInMonth(date),now=Date.now();
 const days=[...new Set([0,1,len-2,len-1])].filter(j=>j>=0&&j<len);
 const target=days.map(j=>astro(iso(start+j*DAY),c.lat,c.lon,true)).filter(Boolean)
  .map(o=>({...o,observation:true})).find(o=>o.best>=now-5*DAY&&o.best<=now+16*DAY&&!cachedWeather(o));
 if(!target)return;
 // A single location forecast contains all available hourly samples for the month.
 getForecast(target).then(()=>{
  if(page===5&&pane==="calendar"&&cfg.useWeather&&locationKey()===key&&monthStart(date)===month)render();
 });
}
function summary(o){
 let combined=observationDisplayScore(o,weather),hasData=!cfg.useWeather||weather!=null;
 const below=o.below??(o.horizon.mh.altitude+Math.asin(MOON_KM/(o.horizon.m.dist*A.KM_PER_AU))/RAD<=0);
 const notice=below?'<div class="belowNotice">'+tr("القمر تحت الأفق","Moon below horizon")+'</div>':'';
 return '<div class="crescentHeadline">'+'<div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-direction:row-reverse">'+phaseGraphic(o.phase,true)+'<div><div style="color:var(--gold);font-weight:bold;font-size:1.2rem">'+new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW",{timeZone:"UTC",weekday:"long"}).format(new Date(date+"T12:00:00Z"))+'</div><h3>'+hd(civil(date))+'</h3><p dir="ltr">'+gd(date)+'</p></div></div>'+modeSwitch(o)+'<div class="crescentScores" style="display:flex;flex-wrap:wrap"><div style="flex:1;order:2">'+tr("فلكيًا","Astronomical")+'<strong style="color:'+C[metricColor(o.astro)]+'">'+Math.round(o.astro)+'%</strong>'+scoreDescription(o.astro)+'</div><div style="flex:1;order:3">'+tr("حالة الطقس","Weather")+'<strong style="color:'+C[metricColor(weather?weather.score:null)]+'">'+(weather?Math.round(weather.score)+"%":weatherBusy?"…":"—")+'</strong>'+(weather?scoreDescription(weather.score):'<span class="crescentStatus" style="background:'+C[7]+'">'+tr("غير متاح","Unavailable")+'</span>')+'</div><div style="flex:0 0 100%;order:1">'+(brightMoon(o)?tr("نسبة إمكانية رؤية القمر","Moon visibility score"):tr("نسبة إمكانية رؤية الهلال","Crescent visibility score"))+notice+'<div style="display:flex;align-items:center;gap:12px"><strong style="flex:1;font-size:2.5rem;color:'+C[metricColor(combined)]+'">'+Math.round(combined)+'%</strong><div style="flex:1;font-size:1.2rem">'+scoreDescription(combined)+'</div></div>'+'</div></div>'+(hasData?"":'<p class="crescentWarning">'+tr("النتيجة المعروضة فلكية مؤقتة؛ لم تتوفر بيانات الطقس لاستكمال التقييم.","Astronomical-only provisional result; weather data unavailable.")+'</p>')+'</div>'}
function render(){
 if(page!==5)return;
 let c=coords(),en=prefs.lang==="en",month=monthStart(date),first=civil(month),selected=observation(date,c.lat,c.lon,false);
 let monthName=new Intl.DateTimeFormat(en?"en-GB-u-ca-islamic-civil":"ar-KW-u-ca-islamic-civil-nu-arab",{timeZone:"UTC",month:"long",year:"numeric"}).format(new Date(first+offsetOn(first)*DAY));
 let head='<section id="crescentApp"><style>.crescentMetricCard{display:grid!important;grid-template-rows:2.5em 100px 2em 3em;grid-template-columns:minmax(0,1fr);justify-items:stretch;text-align:center;align-items:center;min-height:220px}.crescentMetricCard .crescentStatus{display:flex;align-items:center;justify-content:center;min-height:3em;width:100%;box-sizing:border-box}.crescentIcon{width:100%!important;max-width:none!important;display:block!important}.crescentIcon svg{height:100px;width:100%}.crescentMetricCard>span,.crescentMetricCard>strong{width:100%;text-align:center;box-sizing:border-box}.skyTimes td:first-child{width:61%;text-align:start}.skyTimes td,.skyTimes p,.skyTimes h3,.skyTimes .skyName{font-size:1.15rem!important}.skyTimes .skyName{display:flex;align-items:center;gap:.4em;font-weight:600}.skyTimes svg{flex:none;width:1.65em;height:1.2em}.skyTimes td>span[dir=ltr]{font-size:1.38rem!important;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.skyTimes td>div{font-size:1rem;text-align:left}.skyTimes h3,.skyTimes p[dir=ltr]{text-align:center;margin:.25em 0}.skyTimes table{margin-top:.8em}@media(max-width:360px){.skyTimes .skyName{font-size:1.06rem!important;gap:.25em}.skyTimes td>div{font-size:.89rem}}.crescentAccordion summary{font-size:1.15rem;padding:16px 8px}</style><h2>'+tr("الاستهلال","Crescent observation")+'</h2>';
 if(detailKey&&selected){$('feature').innerHTML='<section id="crescentApp"><div style="position:sticky;top:4px;z-index:5;height:0;text-align:end;pointer-events:none"><button class="crescentCompactBack" onclick="crescentExplain(null)">'+tr("العودة","Back")+'</button></div>'+defs.map(d=>'<section id="crescent-metric-'+d[0]+'" style="scroll-margin-top:36px;padding:16px 0;border-bottom:2px solid #c9a96d">'+metricScreen(selected,d[0])+'</section>').join("")+'</section>';return;}
 if(pane==="calendar"){
   head+='<div style="display:flex;margin-bottom:10px">'+placeButton()+'</div>';
   let length=daysInMonth(date);length=Math.min(31,Math.max(1,length));let dates=[],weekHeader=[];
   for(let i=0;i<7;i++){let wd=(en?1+i:i)%7;let sample=Date.UTC(2026,0,4+wd);weekHeader.push('<span>'+new Intl.DateTimeFormat(en?"en-GB":"ar-KW-u-nu-latn",{timeZone:"UTC",weekday:"short"}).format(sample)+'</span>')}
   let startWeek=new Date(first).getUTCDay();if(en)startWeek=(startWeek+6)%7;
   for(let z=0;z<startWeek;z++)dates.push('<span></span>');
   for(let j=0;j<length;j++){let v=first+j*DAY,dd=iso(v),obj=astro(dd,c.lat,c.lon,true),h=savedMonth(dd),today=dd===lday(Date.now()),windowDay=j>=length-2||j<2;
      dates.push('<button class="crescentCell '+(today?"crescentToday":"")+'" onclick="crescentOpenDay(\''+dd+'\')"><b>'+(en?h.d:String(h.d).replace(/[0-9]/g,c=>"٠١٢٣٤٥٦٧٨٩"[+c]))+'</b>'+phaseGraphic(obj?.phase??0,false)+'<small dir="ltr">'+(en?new Date(v).getUTCDate()+'/'+(new Date(v).getUTCMonth()+1):(new Date(v).getUTCMonth()+1)+'/'+new Date(v).getUTCDate())+'</small>'+(windowDay&&obj?'<i style="background:'+C[metricColor(calendarDisplayScore(obj))]+'"></i>':'')+'</button>')}
   head+='<div class="crescentMonthNav" dir="ltr" style="direction:ltr!important;flex-direction:row!important"><button onclick="crescentMonth('+(en?-1:1)+')">‹</button><b style="font-size:clamp(1.35rem,4vw,1.8rem);color:var(--gold);text-align:center">'+escape(monthName)+'</b><button onclick="crescentMonth('+(en?1:-1)+')">›</button></div><div class="crescentGrid" dir="'+(en?"ltr":"rtl")+'">'+weekHeader.join("")+dates.join("")+'</div><button onclick="crescentToday()">'+tr("اليوم","Today")+'</button><p class="crescentNote">'+tr("طور القمر محسوب وقت الغروب المحلي لكل يوم.","Moon phase is calculated at each day's local sunset.")+'</p>';
 }else{
   head+='<div class="crescentMonthNav" dir="ltr" style="direction:ltr!important;flex-direction:row!important"><button onclick="crescentStep('+(en?-1:1)+')">‹</button><button onclick="crescentStep('+(en?1:-1)+')">›</button></div><div style="display:flex;justify-content:space-between;gap:8px;margin:8px 0">'+placeButton()+'<button style="border:1px solid #c9a96d;flex:1" onclick="crescentCalendar()">▦ '+tr("العودة إلى التقويم","Back to calendar")+'</button></div>';
   if(selected)head+=summary(selected)+sections(selected);else head+='<p>'+tr("الحسابات غير متاحة للموقع والتاريخ المختارين.","Astronomical results unavailable for this location and date.")+'</p>';
 }
 let opened=[...document.querySelectorAll(".crescentAccordion")].map(e=>e.open),beforeScroll=$("pageScroll").scrollTop;
 $('feature').innerHTML=head+'</section>';document.querySelectorAll(".crescentAccordion").forEach((e,j)=>{if(opened[j])e.open=true});if(opened.length)$("pageScroll").scrollTop=beforeScroll;let monthNote=document.getElementById("crescentMonthWeatherNote");if(monthNote){let det=monthNote.closest("details");det.addEventListener("toggle",()=>{if(det.open)updateMonthWeather(true)});if(det.open)updateMonthWeather(true)}let mp=document.getElementById("crescentWorld");if(mp){let det=mp.closest("details");det.addEventListener("toggle",()=>{if(det.open)window.crescentMap(null)})}
}
function showDay(d){detailKey=null;currentMode=d===lday(Date.now());date=d;pane="details";weather=null;render();let c=coords(),o=observation(date,c.lat,c.lon,false);if(o)requestWeather(o)}
const locationKey=()=>JSON.stringify([prefs.lat,prefs.lon,zone]);
let activePlace=locationKey(),activeName=placeName(),activeZone=zone;
window.syncCrescentPlace=()=>{
 const key=locationKey(),name=placeName();
 if(activeName!==name){
  activeName=name;
  document.querySelectorAll('#crescentApp .moonPlace span').forEach(el=>el.textContent=name);
 }
 if(key===activePlace)return;
 const oldToday=new Intl.DateTimeFormat('en-CA',{timeZone:activeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()));
 activePlace=key;activeZone=zone;
 if(date===oldToday)date=lday(Date.now());
 if(date!==lday(Date.now()))currentMode=false;
 weatherSeq++;weather=null;weatherBusy=false;cache.clear();
 if(page!==5)return;
 render();
 if(pane==="details")requestWeather(observation(date,prefs.lat,prefs.lon,false));else refreshCalendarWeather();
};
window.crescentOpenDay=showDay;
window.crescentToday=()=>{
 date=lday(Date.now());
 weather=null;
 window.crescentCalendar();
 document.querySelector("#crescentApp .crescentToday")?.scrollIntoView({block:"nearest",inline:"nearest"});
};
window.crescentCalendar=()=>{detailKey=null;pane="calendar";clearFoldSpace();render();$("pageScroll").scrollTop=0;refreshCalendarWeather()};
window.crescentMonth=n=>{let m=monthStart(date),v=n>0?civil(m)+daysInMonth(m)*DAY:civil(m)-DAY;date=monthStart(iso(v));weather=null;pane="calendar";render();refreshCalendarWeather()};
window.crescentStep=n=>{date=iso(civil(date)+n*DAY);currentMode=date===lday(Date.now());weather=null;render();let c=coords(),o=observation(date,c.lat,c.lon,false);if(o)requestWeather(o)};
window.crescentExplain=key=>{if(key){returnScroll=$("pageScroll").scrollTop;detailKey=key;render();document.getElementById("crescent-metric-"+key)?.scrollIntoView({block:"start",behavior:"instant"})}else{detailKey=null;render();let a=document.querySelectorAll(".crescentAccordion");if(a[2])a[2].open=true;$("pageScroll").scrollTop=returnScroll}};
window.crescentSetChoice=x=>{cfg.monthChoice=x;persist()};
window.crescentSetWeather=x=>{cfg.useWeather=x;persist();weather=null;render();if(pane==="details"&&x){let c=coords(),o=observation(date,c.lat,c.lon,false);if(o)requestWeather(o)}else if(x)refreshCalendarWeather()};
window.crescentReset=()=>{cfg.useWeather=true;cfg.monthWeather=true;cfg.monthChoice="sighting";persist();weather=null;render();if(pane==="details"){let c=coords();requestWeather(observation(date,c.lat,c.lon,false))}else refreshCalendarWeather()};
window.crescentManualApply=()=>{alert(tr("التعديل غير مفعّل في هذه النسخة الأولية","Calendar changes are disabled in this preliminary trial"));return;
 let elem=document.getElementById("crescentManualDate"),d=elem?.value;
 if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(d))return;
 let ms=civil(d),last=fastDate(ms+offsetOn(ms)*DAY),previous=fastDate(ms-DAY+offsetOn(ms-DAY)*DAY);
 // A manual correction must make the chosen date Hijri day 1, and the prior date day 29 or 30.
 let shift=(last.d-1),target=offsetOn(ms)-shift;
 if(target < -2||target>2||!(previous.d===29||previous.d===30)){alert(tr("لا يمكن تعديل بداية الشهر: تأكد من كون الشهر السابق 29 أو 30 يومًا وأن التصحيح ضمن يومين.","Cannot set month start: previous month must contain 29 or 30 days and correction must be within two days."));return}
 if(!confirm(tr("اعتماد هذا التاريخ بداية للشهر الهجري في كامل التطبيق؟","Use this date as the month start throughout the app?")))return;
 let history=(prefs.hijriHistory||[]).filter(x=>x.from!==ms);
 history.push({from:ms,offset:target,source:"crescent-manual"});
 prefs.hijriHistory=history.sort((a,b)=>a.from-b.from);save();tick();showDay(d);
};
let moonTouch=null,moonSliding=false,moonBlock=0;
const moonRoot=document.querySelector("main");
function moonShift(x,t="none"){let e=document.getElementById("crescentApp");if(e){e.style.transition=t;e.style.transform="translateX("+x+"px)"}}
moonRoot.addEventListener("touchstart",e=>{if(page!==5||moonSliding||e.touches.length!==1||!e.target.closest("#crescentApp")||e.target.closest("canvas,input,select,textarea,label,button:not(.crescentCell),a"))return;moonTouch={x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,axis:null}},{passive:true});
moonRoot.addEventListener("touchmove",e=>{if(!moonTouch||page!==5)return;if(e.touches.length!==1){moonTouch=null;moonShift(0);return}let dx=e.touches[0].clientX-moonTouch.x,dy=e.touches[0].clientY-moonTouch.y;if(!moonTouch.axis&&Math.max(Math.abs(dx),Math.abs(dy))>10)moonTouch.axis=Math.abs(dx)>Math.abs(dy)*1.3?"x":"y";if(moonTouch.axis==="x"){if(e.cancelable)e.preventDefault();moonTouch.dx=dx;moonShift(dx)}},{passive:false});
function moonFinish(cancel=false){let t=moonTouch;moonTouch=null;if(!t||t.axis!=="x")return;moonBlock=Date.now()+350;if(cancel||Math.abs(t.dx)<55){moonShift(0,"transform 160ms ease-out");return}moonSliding=true;let sign=Math.sign(t.dx),n=sign,w=moonRoot.clientWidth;moonShift(sign*w,"transform 150ms ease-in");setTimeout(()=>{if(page!==5){moonSliding=false;return}if(pane==="calendar")window.crescentMonth(n);else window.crescentStep(n);moonShift(-sign*w);requestAnimationFrame(()=>requestAnimationFrame(()=>{moonShift(0,"transform 200ms ease-out");setTimeout(()=>{moonSliding=false},210)}))},155)}
moonRoot.addEventListener("touchend",()=>moonFinish(),{passive:true});moonRoot.addEventListener("touchcancel",()=>moonFinish(true),{passive:true});moonRoot.addEventListener("click",e=>{if(Date.now()<moonBlock&&e.target.closest("#crescentApp")){e.preventDefault();e.stopImmediatePropagation()}},true);
let lastMinute=-1,lastCivilDay=lday(Date.now());
setInterval(()=>{if(page!==5||pane!=="details")return;const today=lday(Date.now());if(!currentMode){if(lastCivilDay!==today){lastCivilDay=today;render()}return}lastCivilDay=today;let m=Math.floor(Date.now()/60000);if(m===lastMinute)return;lastMinute=m;date=lday(Date.now());let c=coords(),o=observation(date,c.lat,c.lon);weather=cachedWeather(o);render();if(!weather)requestWeather(o)},1000);
let firstMoonView=true;
window.moonView=()=>{if(firstMoonView){firstMoonView=false;currentMode=true;date=lday(Date.now());pane="details";weather=null;}render();if(pane==="details"){let c=coords(),o=observation(date,c.lat,c.lon);if(!weather)requestWeather(o)}else refreshCalendarWeather()};
})();