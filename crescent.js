/* Crescent v19.1.0 development preview. Uses Astronomy Engine (MIT).
   Metrics and scores are heuristic research indicators, not calibrated probabilities.
   Official month automation and global map are NOT active in this review build. */
(function(){
"use strict";
const A=window.Astronomy, DAY=86400000, RAD=Math.PI/180, MOON_KM=1737.4;
const C=["#006b30","#269b38","#91cf65","#f1d34c","#e6a323","#ed792b","#df3030","#8b949e"];
const L=[["ممكن جدًا","Very possible"],["ممكن","Possible"],["ممكن بصعوبة","Difficult but possible"],["متعذر غالبًا","Usually unlikely"],["متعذر","Unlikely"],["متعذر جدًا","Extremely unlikely"],["مستحيل","Impossible (model)"],["غير قابل للتقييم","Unavailable"]];
const tr=(ar,en)=>prefs.lang==="en"?en:ar;
const n=x=>Number.isFinite(x)?Number(x.toFixed(2)).toLocaleString(prefs.lang==="en"?"en-GB":"ar-KW",{maximumFractionDigits:2}):"—";
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso=d=>new Date(d).toISOString().slice(0,10);
const lday=d=>new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(d));
const civil=d=>Date.parse(d+"T00:00:00Z");
const dateFmt=t=>t==null?"—":new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW",{timeZone:zone,day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:prefs.clock==="12"}).format(new Date(t));
function metricColor(score){if(score==null||!Number.isFinite(score))return 7;if(score>=90)return 0;if(score>=75)return 1;if(score>=50)return 2;if(score>=35)return 3;if(score>=20)return 4;if(score>=1)return 5;return 6;}
function interpolate(x,arr){if(!Number.isFinite(x))return null;if(x<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++)if(x<=arr[i][0]){let [a,b]=arr[i-1],[c,d]=arr[i];return b+(d-b)*(x-a)/(c-a)}return arr[arr.length-1][1];}
function localEvent(body,obs,d,direction){let start=civil(d)-18*3600000, cursor=start;for(let i=0;i<3;i++){let r=A.SearchRiseSet(body,obs,direction,new Date(cursor),1.6);if(!r)return null;let ms=r.date.getTime(),local=lday(ms);if(local===d)return ms;if(local>d)return null;cursor=ms+1000;}return null;}
function geo(t,obs){let when=new Date(t);let m=A.Equator(A.Body.Moon,when,obs,true,true),s=A.Equator(A.Body.Sun,when,obs,true,true);let mh=A.Horizon(when,obs,m.ra,m.dec,"normal"),sh=A.Horizon(when,obs,s.ra,s.dec,"normal");let m0=A.Horizon(when,obs,m.ra,m.dec,"none"),s0=A.Horizon(when,obs,s.ra,s.dec,"none");return {m,mh,m0,sh,s0,elong:A.AngleBetween(m.vec,s.vec),arcv:m0.altitude-s0.altitude,daz:Math.abs(((mh.azimuth-sh.azimuth+540)%360)-180)};}
const cache=new Map();
function astro(d,lat,lon,quick){let key=d+"/"+lat.toFixed(3)+"/"+lon.toFixed(3)+"/"+(quick?"q":"f");if(cache.has(key))return cache.get(key);
try{
 let ob=new A.Observer(lat,lon,0),sunset=localEvent(A.Body.Sun,ob,d,-1),sunrise=quick?null:localEvent(A.Body.Sun,ob,d,1);
 if(sunset===null)return null;
 let horizon=geo(sunset,ob),moonrise=quick?null:localEvent(A.Body.Moon,ob,d,1);
 let moonset=localEvent(A.Body.Moon,ob,d,-1);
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
let cfg={usePrayerLocation:true,lat:29.27,lon:48.02,useWeather:true,monthChoice:"sighting",manual:{}};
try{cfg={...cfg,...JSON.parse(localStorage.getItem("crescentSettings")||"{}")}}catch(e){}
let date=lday(Date.now()),pane="calendar",weather=null,weatherBusy=false,mapExpanded=false;
function coords(){return cfg.usePrayerLocation?{lat:prefs.lat,lon:prefs.lon}:{lat:Number(cfg.lat),lon:Number(cfg.lon)}}
function persist(){localStorage.setItem("crescentSettings",JSON.stringify(cfg))}
function savedMonth(d){return fastDate(civil(d)+offsetOn(civil(d))*DAY)}
function monthStart(d){let v=civil(d),month=savedMonth(d).m;for(let j=0;j<32&&savedMonth(iso(v-DAY)).m===month;j++)v-=DAY;return iso(v)}
function daysInMonth(d){let day=civil(monthStart(d)),month=savedMonth(d).m,count=0;while(count<32&&savedMonth(iso(day+count*DAY)).m===month)count++;return count}
function phaseGraphic(phase,large){let r=large?42:17,x=r+3,k=Math.cos(phase*RAD),wax=phase<180,ellipse=Math.max(.05,r*Math.abs(k));return '<svg viewBox="0 0 '+(2*x)+' '+(2*x)+'" width="'+(large?104:39)+'" height="'+(large?104:39)+'" aria-hidden="true"><circle cx="'+x+'" cy="'+x+'" r="'+r+'" fill="#35444c" stroke="#89969b"/><path d="M'+x+' '+(x-r)+' A'+r+' '+r+' 0 0 '+(wax?1:0)+' '+x+' '+(x+r)+' A'+ellipse+' '+r+' 0 0 '+(wax?(k>0?0:1):(k>0?1:0))+' '+x+' '+(x-r)+'Z" fill="#f5e4bf"/></svg>'}
function icon(which,v){let color="#e9d3a6",p=Number.isFinite(v)?v:0,rr=13;switch(which){
 case "age":return '<svg viewBox="0 0 110 55"><path d="M8 37H100" stroke="'+color+'" stroke-width="2"/><path d="M8 32V42M55 32V42M100 32V42" stroke="'+color+'"/><circle cx="'+(8+clamp(p,0,48)/48*92)+'" cy="37" r="5" fill="'+color+'"/><text x="55" y="17" text-anchor="middle" fill="'+color+'" font-size="11">'+n(p)+' h</text></svg>';
 case "lag":return '<svg viewBox="0 0 110 55"><path d="M8 39H103" stroke="#6c7c89" stroke-width="7"/><path d="M8 39H'+(8+clamp(p,0,80)/80*95)+'" stroke="#e7c76e" stroke-width="7"/><circle cx="10" cy="19" r="7" fill="#ffcd6e"/><path d="M11 27V34" stroke="#ffcd6e"/><path d="M101 27V42" stroke="'+color+'"/><path d="M93 17a8 8 0 1 1 16 0" stroke="'+color+'" fill="none"/></svg>';
 case "elong":case "arcv":case "alt":return '<svg viewBox="0 0 110 55"><path d="M7 44H103" stroke="#a4b3b9"/><circle cx="28" cy="42" r="7" fill="#ffca63"/><circle cx="80" cy="'+(42-clamp(p,0,20)*1.5)+'" r="6" fill="'+color+'"/><path d="M28 42L80 '+(42-clamp(p,0,20)*1.5)+'" stroke="'+color+'" stroke-dasharray="3 2"/><path d="M51 41A22 22 0 0 0 47 31" stroke="#78d4be" fill="none"/></svg>';
 case "daz":return '<svg viewBox="0 0 110 55"><circle cx="55" cy="27" r="24" stroke="'+color+'" fill="none"/><path d="M55 6V49M34 27H76" stroke="#6b7f8d"/><path d="M55 27L76 18M55 27L'+(55+19*Math.cos(p*RAD))+' '+(27-19*Math.sin(p*RAD))+'" stroke="#e9ce94" stroke-width="3"/></svg>';
 case "illumination":case "width":return '<svg viewBox="0 0 110 55"><circle cx="55" cy="27" r="21" fill="#3f4f57" stroke="#9daab2"/><path d="M55 6A21 21 0 0 1 55 48A'+Math.max(.1,21*(1-2*clamp(p,0,100)/100))+' 21 0 0 1 55 6Z" fill="'+color+'"/><path d="M86 11V45" stroke="#c9a96d" stroke-dasharray="3 2"/></svg>';
 case "cloud":return '<svg viewBox="0 0 110 55"><path d="M18 37Q8 29 17 22Q19 14 30 16Q40 5 50 18Q66 12 68 26Q80 37 66 40H25Z" fill="#91a2af" opacity="'+(0.3+.006*clamp(p,0,100))+'"/><path d="M55 25Q69 10 83 23" fill="none" stroke="'+color+'" stroke-width="2"/></svg>';
 case "visibility":return '<svg viewBox="0 0 110 55"><path d="M10 42L28 20L45 42L63 14L93 42" fill="none" stroke="'+color+'" stroke-width="2" opacity="'+(0.2+.8*clamp(p,0,40)/40)+'"/><path d="M4 46H105" stroke="#8ca1aa"/><path d="M9 13H103M9 24H103M9 35H103" stroke="#a9b6bd" opacity=".35"/></svg>';
 default:return ""}}
function scoreDescription(score){let c=metricColor(score);return '<span class="crescentStatus" style="background:'+C[c]+'">'+tr(...L[c])+'</span>'}
const defs=[
["age","عمر الهلال","Moon age","ساعة","h","الفترة منذ الاقتران الجغرافي حتى أفضل وقت للرصد.","Hours since geocentric conjunction at optimal local viewing time."],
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
function weatherScore(cloud,vis){
 let cs=cloud===0?100:interpolate(cloud,[[0,89],[20,75],[40,50],[60,35],[80,20],[100,1]]);
 let vs=interpolate(vis,[[0,0],[1,1],[5,20],[10,35],[20,50],[30,75],[40,90],[50,100]]);
 let vc=vis<1?.9:vis<5?19:vis<10?34:vis<20?49:vis<30?74:vis<40?89:100;
 let wc=cloud>80?52-(cloud-80)*47/20:cloud>0?89:100;
 return clamp(Math.min(cs*.6+vs*.4,vc,wc),0,100)}
function nearNewMonth(d){let h=savedMonth(d),len=daysInMonth(d);return h.d<=2||h.d>=len-1}
let forecast=new Map();
async function requestWeather(o){
 weather=null;
 if(!nearNewMonth(date)){render();return}
 let key=lday(o.best)+"/"+o.lat.toFixed(2)+"/"+o.lon.toFixed(2);
 if(forecast.has(key)&&Date.now()-forecast.get(key).saved<3*3600000){weather=forecast.get(key).data;render();return}
 if(weatherBusy)return;weatherBusy=true;render();
 try{
 let endpoint="https://api.open-meteo.com/v1/forecast?latitude="+encodeURIComponent(o.lat)+"&longitude="+encodeURIComponent(o.lon)+"&hourly=cloud_cover,visibility&timezone=UTC&forecast_days=16&timeformat=unixtime";
 let res=await fetch(endpoint,{cache:"no-store"});if(!res.ok)throw Error(res.status);
 let json=await res.json(),arr=json.hourly;if(!arr||!arr.time?.length)throw Error("No hourly data");
 let nearest=arr.time.reduce((best,t,i)=>Math.abs(t*1000-o.best)<Math.abs(arr.time[best]*1000-o.best)?i:best,0);
 if(Math.abs(arr.time[nearest]*1000-o.best)>5400000)throw Error("Forecast outside range");
 let cloud=arr.cloud_cover[nearest],vis=arr.visibility[nearest]/1000;
 if(!Number.isFinite(cloud)||!Number.isFinite(vis))throw Error("Missing atmospheric fields");
 weather={cloud,visibility:vis,score:weatherScore(cloud,vis),at:arr.time[nearest]*1000};
 forecast.set(key,{saved:Date.now(),data:weather})
 }catch(e){weather=null;console.info("Crescent weather not available",e)}finally{weatherBusy=false;render()}
}
function present(o){return o?{
 age:o.age,lag:o.lag,elong:o.g.elong,illumination:o.illumination,width:o.width,arcv:o.g.arcv,alt:o.alt,daz:o.g.daz,
 cloud:weather?.cloud??null,visibility:weather?.visibility??null
}:{}}
function scoreFor(o,key){if(!o)return null;if(["age","lag","width","arcv","alt"].includes(key))return o.parts[key];if(key==="elong")return o.g.elong<7?0:80;if(key==="illumination")return o.parts.width;if(key==="cloud")return weather?.cloud===undefined?null:weather.cloud===0?100:interpolate(weather.cloud,[[0,89],[20,75],[40,50],[60,35],[80,20],[100,1]]);if(key==="visibility")return weather==null?null:interpolate(weather.visibility,[[0,0],[1,1],[5,20],[10,35],[20,50],[30,75],[40,90],[50,100]]);return null}
function card(o,d){let key=d[0],v=present(o)[key],score=scoreFor(o,key),col=metricColor(score);if(key==="daz")col=7;
 return '<button class="crescentMetricCard" onclick="crescentExplain(\''+key+'\')"><span>'+tr(d[1],d[2])+'</span><span class="crescentIcon">'+icon(key,v)+'</span><strong>'+n(v)+' <small>'+tr(d[3],d[4])+'</small></strong><span class="crescentStatus" style="background:'+C[col]+'">'+tr(...L[col])+'</span></button>'}
function explain(key){let d=defs.find(a=>a[0]===key),o=astro(date,coords().lat,coords().lon,false);if(!d||!o)return;let v=present(o)[key],s=scoreFor(o,key);document.getElementById("crescentExplanation").innerHTML='<button onclick="crescentExplain(null)">'+tr("إغلاق الشرح","Close")+'</button><h3>'+tr(d[1],d[2])+'</h3>'+icon(key,v)+'<p>'+tr(d[5],d[6])+'</p><p>'+tr("القيمة المحسوبة","Calculated value")+': <b>'+n(v)+'</b> '+tr(d[3],d[4])+'</p>'+scoreDescription(s)+'<p><small>'+tr("الحدود اللونية من نموذج التطبيق المعتمد، وهي مؤشرات وليست أدلة قاطعة على الرؤية. تحتاج الأرقام القياسية إلى مراجعة وثائقها قبل عرضها.","Color thresholds belong to the app model and are not proof of visibility. Historical record references await verification before publication.")+'</small></p>';document.getElementById("crescentExplanation").hidden=false}
function diagram(o){if(!o)return '';let sun=o.g.sh,m=o.g.mh,dx=o.g.daz,moonY=94-clamp(m.altitude,-15,30)*2,sunY=94-clamp(sun.altitude,-15,30)*2;return '<svg viewBox="0 0 330 160" width="100%" role="img" aria-label="'+tr("موقع الشمس والقمر فوق الأفق","Sun and Moon above horizon")+'"><rect width="330" height="160" rx="10" fill="#1c3549"/><path d="M0 95H330V160H0Z" fill="#32473a"/><path d="M0 95H330" stroke="#f2e4c8"/><circle cx="85" cy="'+sunY+'" r="10" fill="#ffca65"/><circle cx="238" cy="'+moonY+'" r="8" fill="#f7e6bd"/><path d="M85 '+sunY+'L238 '+moonY+'" stroke="#f9d9a7" stroke-dasharray="5 3"/><path d="M238 '+moonY+'V95" stroke="#8bdeca" stroke-dasharray="4 3"/><text x="85" y="'+(sunY-16)+'" text-anchor="middle" fill="#fff" font-size="12">'+tr("الشمس","Sun")+'</text><text x="238" y="'+(moonY-14)+'" text-anchor="middle" fill="#fff" font-size="12">'+tr("القمر","Moon")+'</text><text x="165" y="138" text-anchor="middle" fill="#fff" font-size="12">'+tr("الأفق — الرسم توضيحي وغير مقياسي","Horizon — schematic, not to scale")+'</text></svg><p>'+tr("الاستطالة الحقيقية","True elongation")+': '+n(o.g.elong)+'° · ARCV '+n(o.g.arcv)+'° · DAZ '+n(dx)+'°</p>'}
function sections(o){
 let r=[],add=(ar,en,body)=>r.push('<details class="crescentAccordion"><summary>'+tr(ar,en)+'</summary><div>'+body+'</div></details>');
 const times=[["شروق الشمس","Sunrise",o.sunrise],["غروب الشمس","Sunset",o.sunset],["شروق القمر","Moonrise",o.moonrise],["غروب القمر","Moonset",o.moonset],["أفضل وقت للرصد","Optimal viewing",o.best],["الاقتران","Conjunction",o.conjunction]];
 add("المواقيت الفلكية","Astronomical times",times.map(a=>'<p>'+tr(a[0],a[1])+': <bdi>'+dateFmt(a[2])+'</bdi></p>').join('')+'<p>'+tr("مدة المكث","Moon lag")+': '+n(o.lag)+' '+tr("دقيقة","min")+'</p>');
 add("معايير إمكانية الرؤية العشرة","Ten visibility criteria",'<div class="crescentCards">'+defs.map(d=>card(o,d)).join('')+'</div><div id="crescentExplanation" hidden></div>');
 add("موقع القمر والشمس بالنسبة إلى الأفق","Moon and Sun against the horizon",diagram(o));
 add("خريطة الرؤية العالمية","Global astronomical visibility map",'<p class="crescentWarning">'+tr("لم تُفعّل خريطة الرؤية العالمية بعد؛ نتحقق من دقة الحساب الجغرافي قبل نشرها. لا تُعرض خريطة تقديرية باعتبارها نتيجة حقيقية.","Global visibility map is not yet enabled while its geographic accuracy is being validated.")+'</p>');
 add("معايير الرؤية ودلالات الألوان","Scoring criteria and colours",C.map((color,i)=>'<p><span class="crescentStatus" style="background:'+color+'">'+tr(...L[i])+'</span></p>').join('')+'<p>'+tr("النسب مؤشرات حسابية غير مُعايرة إحصائيًا، ولا تثبت رؤية الهلال.","Scores are uncalibrated heuristic indicators, not proof of sighting.")+'</p>');
 add("تعديل بداية الشهر الهجري","Adjust Hijri month start",monthSettings(o));
 add("إعدادات الاستهلال","Crescent settings",settings());
 return r.join('')
}
function monthSettings(o){let names=[["astronomical","بداية الشهر الهجري فلكيًا","Astronomical month start"],["sighting","بداية الشهر الهجري بالرؤية","Visible crescent month start"],["office","بداية الشهر الهجري بحسب موقع مكتب السيد السيستاني","Sistani office website"],["manual","بداية الشهر الهجري بإدخال يدوي","Manual month start"]];
 return '<div class="crescentMethods">'+names.map(([v,ar,en])=>'<label class="crescentMethod"><input type="radio" name="crescentMethod" value="'+v+'" '+(cfg.monthChoice===v?"checked":"")+' onchange="crescentSetChoice(this.value)"><b>'+tr(ar,en)+'</b></label>').join('')+'</div><p class="crescentWarning">'+tr("يُحفظ الاختيار؛ التغيير التلقائي للشهور لم يُفعّل بعد، إلى أن يتوفر إعلان رسمي قابل للتحقق وتُختبر شروط 29/30 يومًا.","Selection is saved. Automatic month changes are disabled until an authoritative verified feed and 29/30-day checks are ready.")+'</p><label><input type="checkbox" '+(cfg.useWeather?"checked":"")+' onchange="crescentSetWeather(this.checked)">'+tr("اعتبار حالة الطقس في تقييم الرؤية","Include weather in visibility scores")+'</label><p>'+tr("شرط الرؤية المعتمد: 51% في نطاق اتحاد الأفق.","Visibility threshold: 51% in the shared-horizon region.")+'</p><p><b>'+tr("تصحيح الرزنامة يدويًا","Manual calendar correction")+'</b></p><input id="crescentManualDate" type="date" value="'+date+'"><button onclick="crescentManualApply()">'+tr("اعتماد أول يوم للشهر المحدد","Set first day of selected month")+'</button><p class="crescentWarning">'+tr("سيُرفض الإدخال إذا نتج عنه شهر أقل من 29 يومًا أو أكثر من 30 يومًا. ويحفظ ضمن سجل تعديلات الرزنامة.","Any correction making a month shorter than 29 or longer than 30 days is rejected and changes are recorded.")+'</p>'}
function settings(){return '<p><label><input type="radio" name="crescentLoc" '+(cfg.usePrayerLocation?"checked":"")+' onchange="crescentSetLoc(true)">'+tr("اعتماد موقع التطبيق","Use prayer app location")+'</label></p><p><label><input type="radio" name="crescentLoc" '+(!cfg.usePrayerLocation?"checked":"")+' onchange="crescentSetLoc(false)">'+tr("موقع مستقل","Separate location")+'</label></p>'+(!cfg.usePrayerLocation?'<p>'+tr("خط العرض","Latitude")+' <input id="crescentLat" type="number" step=".0001" min="-89" max="89" value="'+escape(cfg.lat)+'"></p><p>'+tr("خط الطول","Longitude")+' <input id="crescentLon" type="number" step=".0001" min="-180" max="180" value="'+escape(cfg.lon)+'"></p><button onclick="crescentSaveLoc()">'+tr("حفظ الموقع","Save location")+'</button>':'')+'<p><label><input type="checkbox" '+(cfg.useWeather?"checked":"")+' onchange="crescentSetWeather(this.checked)">'+tr("اعتبار حالة الطقس","Include weather")+'</label></p><button onclick="crescentReset()">'+tr("استعادة الافتراضي","Restore defaults")+'</button>'}
function summary(o){
 let withW=cfg.useWeather&&weather!=null,combined=withW?Math.min(o.astro*weather.score/100,cfg.useWeather&&weather.cloud>0?89:100):o.astro,hasData=!cfg.useWeather||weather!=null;
 return '<div class="crescentHeadline">'+phaseGraphic(o.phase,true)+'<h3>'+hijriText(civil(date))+'</h3><p>'+new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(date+"T12:00:00Z"))+'</p><small>'+escape(cfg.usePrayerLocation?prefs.name:n(o.lat)+", "+n(o.lon))+'</small><div class="crescentScores"><div>'+tr("فلكيًا","Astronomical")+'<strong>'+n(o.astro)+'%</strong>'+scoreDescription(o.astro)+'</div><div>'+tr("حالة الطقس","Weather")+'<strong>'+(weather?n(weather.score)+"%":weatherBusy?"…":"—")+'</strong>'+(weather?scoreDescription(weather.score):'<span class="crescentStatus" style="background:'+C[7]+'">'+tr("غير متاح","Unavailable")+'</span>')+'</div><div>'+tr("التقييم النهائي","Overall")+'<strong>'+n(combined)+'%</strong>'+scoreDescription(combined)+'</div></div>'+(hasData?"":'<p class="crescentWarning">'+tr("النتيجة المعروضة فلكية مؤقتة؛ لم تتوفر بيانات الطقس لاستكمال التقييم.","Astronomical-only provisional result; weather data unavailable.")+'</p>')+'</div>'}
function render(){
 if(page!==5)return;
 let c=coords(),en=prefs.lang==="en",month=monthStart(date),first=civil(month),selected=astro(date,c.lat,c.lon,false);
 let monthName=new Intl.DateTimeFormat(en?"en-GB-u-ca-islamic-civil":"ar-KW-u-ca-islamic-civil-nu-arab",{timeZone:"UTC",month:"long",year:"numeric"}).format(new Date(first+offsetOn(first)*DAY));
 let head='<section id="crescentApp"><h2>'+tr("الاستهلال","Crescent observation")+'</h2>';
 if(pane==="calendar"){
   let length=daysInMonth(date);length=Math.min(31,Math.max(1,length));let dates=[],weekHeader=[];
   for(let i=0;i<7;i++){let wd=(en?1+i:i)%7;let sample=Date.UTC(2026,0,4+wd);weekHeader.push('<span>'+new Intl.DateTimeFormat(en?"en-GB":"ar-KW",{timeZone:"UTC",weekday:"short"}).format(sample)+'</span>')}
   let startWeek=new Date(first).getUTCDay();if(en)startWeek=(startWeek+6)%7;
   for(let z=0;z<startWeek;z++)dates.push('<span></span>');
   for(let j=0;j<length;j++){let v=first+j*DAY,dd=iso(v),obj=astro(dd,c.lat,c.lon,true),h=savedMonth(dd),today=dd===lday(Date.now()),windowDay=j>=length-2||j<2;
      dates.push('<button class="crescentCell '+(today?"crescentToday":"")+'" onclick="crescentOpenDay(\''+dd+'\')"><b>'+h.d+'</b>'+phaseGraphic(obj?.phase??0,false)+'<small>'+new Date(v).getUTCDate()+'/'+(new Date(v).getUTCMonth()+1)+'</small>'+(windowDay&&obj?'<i style="background:'+C[metricColor(obj.astro)]+'"></i>':'')+'</button>')}
   head+='<div class="crescentMonthNav"><button onclick="crescentMonth(-1)">'+(en?"‹":"›")+'</button><b>'+escape(monthName)+'</b><button onclick="crescentMonth(1)">'+(en?"›":"‹")+'</button></div><div class="crescentGrid" dir="'+(en?"ltr":"rtl")+'">'+weekHeader.join("")+dates.join("")+'</div><button onclick="crescentToday()">'+tr("اليوم","Today")+'</button><p class="crescentNote">'+tr("طور القمر محسوب وقت الغروب المحلي لكل يوم.","Moon phase is calculated at each day's local sunset.")+'</p>';
 }else{
   head+='<div class="crescentMonthNav"><button onclick="crescentStep(-1)">'+(en?"‹":"›")+'</button><b>'+tr("تفاصيل الهلال","Crescent details")+'</b><button onclick="crescentStep(1)">'+(en?"›":"‹")+'</button></div><button onclick="crescentCalendar()">'+tr("العودة إلى التقويم","Back to calendar")+'</button>';
   if(selected)head+=summary(selected)+sections(selected);else head+='<p>'+tr("الحسابات غير متاحة للموقع والتاريخ المختارين.","Astronomical results unavailable for this location and date.")+'</p>';
 }
 $('feature').innerHTML=head+'</section>';
}
function showDay(d){date=d;pane="details";weather=null;render();let c=coords(),o=astro(date,c.lat,c.lon,false);if(o&&cfg.useWeather)requestWeather(o)}
window.crescentOpenDay=showDay;
window.crescentToday=()=>{date=lday(Date.now());pane="calendar";render()};
window.crescentCalendar=()=>{pane="calendar";render()};
window.crescentMonth=n=>{let m=monthStart(date),v=n>0?civil(m)+daysInMonth(m)*DAY:civil(m)-DAY;date=monthStart(iso(v));weather=null;pane="calendar";render()};
window.crescentStep=n=>showDay(iso(civil(date)+n*DAY));
window.crescentExplain=key=>{if(key)explain(key);else document.getElementById("crescentExplanation").hidden=true};
window.crescentSetChoice=x=>{cfg.monthChoice=x;persist()};
window.crescentSetWeather=x=>{cfg.useWeather=x;persist();weather=null;render();if(pane==="details"&&x){let c=coords(),o=astro(date,c.lat,c.lon,false);if(o)requestWeather(o)}};
window.crescentSetLoc=x=>{cfg.usePrayerLocation=x;persist();weather=null;render()};
window.crescentSaveLoc=()=>{let lat=Number(document.getElementById("crescentLat")?.value),lon=Number(document.getElementById("crescentLon")?.value);if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>89||Math.abs(lon)>180){alert(tr("إحداثيات غير صالحة","Invalid coordinates"));return}cfg.lat=lat;cfg.lon=lon;persist();weather=null;render()};
window.crescentReset=()=>{cfg.usePrayerLocation=true;cfg.useWeather=true;cfg.monthChoice="sighting";persist();weather=null;render()};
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
window.moonView=render;
})();