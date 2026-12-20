/* Crescent v19.1.0 development preview. Uses Astronomy Engine (MIT).
   Metrics and scores are heuristic research indicators, not calibrated probabilities.
   Official month automation and global map are NOT active in this review build. */
(function(){
"use strict";
const A=window.Astronomy, DAY=86400000, RAD=Math.PI/180, MOON_KM=1737.4;
const C=["#006b30","#269b38","#91cf65","#f1d34c","#e6a323","#ed792b","#df3030","#8b949e"];
const L=[["ممكن جدًا","Very possible"],["ممكن","Possible"],["ممكن بصعوبة","Difficult but possible"],["متعذر غالبًا","Usually unlikely"],["متعذر","Unlikely"],["متعذر جدًا","Extremely unlikely"],["مستحيل","Impossible (model)"],["غير قابل للتقييم","Unavailable"]];
const tr=(ar,en)=>prefs.lang==="en"?en:ar;
const n=x=>Number.isFinite(x)?Number(x.toFixed(2)).toLocaleString(prefs.lang==="en"?"en-GB":"ar-KW-u-nu-latn",{maximumFractionDigits:3}):"—";
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso=d=>new Date(d).toISOString().slice(0,10);
const lday=d=>new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(d));
const civil=d=>Date.parse(d+"T00:00:00Z");
const hd=t=>{let z=hijriText(t);return prefs.lang==="en"?z.replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)):z.replace(/[0-9]/g,c=>"٠١٢٣٤٥٦٧٨٩"[+c])};
const gd=d=>{let a=d.split("-");return prefs.lang==="en"?a[2]+"/"+a[1]+"/"+a[0]:a.join("/")};
const clockOnly=t=>t==null?"—":new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW-u-nu-latn",{timeZone:zone,hour:"2-digit",minute:"2-digit",hour12:prefs.clock==="12"}).format(new Date(t));
const dateFmt=t=>t==null?"—":new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW-u-nu-latn",{timeZone:zone,day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:prefs.clock==="12"}).format(new Date(t));
function metricColor(score){if(score==null||!Number.isFinite(score))return 7;if(score>=90)return 0;if(score>=75)return 1;if(score>=50)return 2;if(score>=35)return 3;if(score>=20)return 4;if(score>=1)return 5;return 6;}
function interpolate(x,arr){if(!Number.isFinite(x))return null;if(x<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++)if(x<=arr[i][0]){let [a,b]=arr[i-1],[c,d]=arr[i];return b+(d-b)*(x-a)/(c-a)}return arr[arr.length-1][1];}
function localEvent(body,obs,d,direction,localZone){let start=civil(d)-18*3600000, cursor=start;for(let i=0;i<3;i++){let r=A.SearchRiseSet(body,obs,direction,new Date(cursor),1.6);if(!r)return null;let ms=r.date.getTime(),local=localZone?iso(ms+localZone*3600000):lday(ms);if(local===d)return ms;if(local>d)return null;cursor=ms+1000;}return null;}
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
let cfg={usePrayerLocation:true,lat:29.27,lon:48.02,useWeather:true,monthChoice:"sighting",manual:{}};
try{cfg={...cfg,...JSON.parse(localStorage.getItem("crescentSettings")||"{}")}}catch(e){}
let date=lday(Date.now()),pane="calendar",weather=null,weatherBusy=false,mapExpanded=false;
function coords(){return cfg.usePrayerLocation?{lat:prefs.lat,lon:prefs.lon}:{lat:Number(cfg.lat),lon:Number(cfg.lon)}}
function persist(){localStorage.setItem("crescentSettings",JSON.stringify(cfg))}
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
 case "visibility":return '<svg viewBox="0 0 110 55"><path d="M10 42L28 20L45 42L63 14L93 42" fill="none" stroke="'+color+'" stroke-width="2" opacity="'+(0.2+.8*clamp(p,0,40)/40)+'"/><path d="M4 46H105" stroke="#8ca1aa"/><path d="M9 13H103M9 24H103M9 35H103" stroke="#a9b6bd" opacity=".35"/></svg>';
 default:return ""}}
function scoreDescription(score){let c=metricColor(score);return '<span class="crescentStatus" style="background:'+C[c]+';color:'+(c===2||c===6?"white":"#102c36")+';display:inline-flex;align-items:center;justify-content:center;min-height:2.5em;width:100%;max-width:230px;box-sizing:border-box;font-size:inherit">'+tr(...L[c])+'</span>'}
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

const scales={age:[0,15,18,21,24,30,36,48],lag:[0,20,29,35,40,50,60,75],width:[0,.1,.137,.17,.2,.33,.5,.8],arcv:[0,4,6,8,10,12,15,20],alt:[0,3,5,7,9,12,15,20],visibility:[0,1,5,10,20,30,40,50],cloud:[0,20,40,60,80,100],elong:[0,7,20]};
function limitsFor(k,o){return k==="illumination"?scales.width.map(x=>100*x/(o.width/(o.illumination/100)||30)):scales[k]}
function art(k,v,o){
const gold="#e7d6ac",white="#fff",sun=(x,y,r=18)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffc05c"/>',moon=(x,y,r=20,w=.22)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#344852" stroke="#81929a"/><path d="M'+x+' '+(y-r)+' A'+r+' '+r+' 0 0 0 '+x+' '+(y+r)+' A'+Math.max(.1,r*(1-w))+' '+r+' 0 0 1 '+x+' '+(y-r)+'" fill="'+gold+'"/>',line=(x,y,X,Y,d=false)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+gold+'" stroke-width="1.5" '+(d?'stroke-dasharray="5 4"':'')+' fill="none"/>',t=(x,y,a,size=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+white+'" font-size="'+size+'">'+escape(a)+'</text>';
let b='',h=190,p=Number.isFinite(v)?v:0;
if(k==="age"){b=sun(280,65)+moon(280,65,15,.01)+moon(55,65,23)+line(78,65,255,65,true)+'<circle cx="170" cy="65" r="24" fill="#203842" stroke="'+gold+'"/>'+line(170,65,170,48)+line(170,65,182,72)+t(280,110,tr("الاقتران","Conjunction"))+t(55,110,tr("وقت الرصد","Viewing time"))+t(170,150,n(v)+" "+tr("ساعة","h"),23)}
if(k==="lag"){let mx=100+clamp(((o.horizon.mh.azimuth-o.horizon.sh.azimuth+540)%360)-180,-35,35)*3;let my=140-clamp(o.alt,-10,25)*4;b=sun(100,140,31)+moon(mx,my,16)+line(mx,my+16,mx-18,140,true)+line(mx+8,my+16,mx-10,140,true)+'<rect y="140" width="340" height="50" fill="#0b222b"/>'+line(0,140,340,140)+t(100,165,tr("غروب الشمس","Sunset"))+t(260,92,n(v)+" "+tr("دقيقة","min"),19)+t(260,114,tr("مدة المكث","Moon lag"))}
if(k==="elong"){b=sun(65,35,24)+moon(275,35,24)+line(65,35,170,160,true)+line(275,35,170,160,true)+'<path d="M137 121 Q170 98 203 121" fill="none" stroke="'+gold+'"/>'+t(170,95,n(v)+"°",23)+t(170,182,tr("الراصد","Observer"))}
if(k==="width"){b=moon(130,85,75,.25)+'<path d="M55 85H74 M55 77V93 M74 77V93 M60 81L55 85L60 89 M69 81L74 85L69 89" stroke="#ed792b" stroke-width="2" fill="none"/>'+line(74,85,245,85,true)+t(265,70,n(v)+"′",22)+t(265,108,tr("السماكة","Width"))}
if(k==="illumination"){[.2,.4,.7,1.1,1.7,2.5].forEach((a,i)=>{b+=moon(30+i*56,65,23,a/8)+t(30+i*56,105,a+"%")});b+=t(170,150,n(v)+"%",23)}
if(k==="arcv"){let sy=110-clamp(o.g.s0.altitude,-20,20)*3,my=110-clamp(o.g.m0.altitude,-20,20)*3,mx=100+clamp(((o.g.mh.azimuth-o.g.sh.azimuth+540)%360)-180,-30,30)*2;b=line(0,110,340,110)+sun(100,sy,12)+moon(mx,my,10)+line(100,sy,210,sy,true)+line(mx,my,210,my,true)+line(210,sy,210,my)+t(270,(sy+my)/2,n(v)+"°",21)+t(290,105,tr("الأفق","Horizon"))}
if(k==="alt"){let y=145-clamp(p,-10,25)*4,mx=230+clamp(((o.horizon.mh.azimuth-o.horizon.sh.azimuth+540)%360)-180,-30,30)*2;b=sun(230,145,15)+moon(mx,y,12)+line(0,145,340,145)+line(30,145,mx,y,true)+'<path d="M85 145 Q85 132 80 125" fill="none" stroke="'+gold+'"/>'+t(115,120,n(v)+"°",21)+t(30,170,tr("الراصد","Observer"))}
if(k==="daz"){let x=170,y=90,pt=a=>[x+65*Math.sin(a*RAD),y-65*Math.cos(a*RAD)];let a=pt(o.g.sh.azimuth),m=pt(o.g.mh.azimuth);b='<circle cx="170" cy="90" r="70" fill="none" stroke="'+gold+'"/>'+line(x,y,...a)+line(x,y,...m)+sun(...a,9)+moon(...m,9)+t(170,12,tr("شمال","N"))+t(170,180,tr("جنوب","S"))+t(260,95,tr("شرق","E"))+t(80,95,tr("غرب","W"))+t(170,112,n(v)+"°",18)}
if(k==="cloud"||k==="visibility"){let arr=k==="cloud"?[0,20,40,60,80,100]:[2,5,10,20,30,40];arr.forEach((a,i)=>{let x=5+i%3*112,y=5+Math.floor(i/3)*90;b+='<g transform="translate('+x+' '+y+')"><rect width="106" height="65" rx="6" fill="#456474"/>';if(k==="cloud"){b+=moon(53,28,19);for(let j=0;j<i;j++)b+='<g fill="#b3c0c7" transform="translate('+(8+j*12)+' '+(35-j*5)+')"><circle cx="12" cy="8" r="9"/><circle cx="24" cy="4" r="12"/><rect x="8" y="7" width="35" height="13" rx="6"/></g>'}else b+='<path d="M0 55L25 17L50 49L78 23L106 55V65H0Z" fill="#253e48"/><rect width="106" height="65" fill="#d0d4d2" opacity="'+(.85-i*.16)+'"/>';b+=t(53,81,a+(k==="cloud"?"%":tr(" كم"," km")))+'</g>'})}
return '<svg viewBox="0 0 340 '+h+'" width="100%" role="img" style="background:#102c36;border-radius:10px">'+b+'</svg>'}
function band(k,v,o){let a=limitsFor(k,o);if(!a)return '';let colors=k==="cloud"?[C[1],C[2],C[3],C[4],C[5]]:k==="elong"?[C[6],C[1]]:C.slice(0,7).reverse();let lo=a[0],hi=a[a.length-1],x=z=>12+316*clamp((z-lo)/(hi-lo),0,1);let b=a.slice(0,-1).map((z,i)=>'<rect x="'+x(z)+'" y="24" width="'+(x(a[i+1])-x(z))+'" height="17" fill="'+colors[i]+'"/>').join('');if(Number.isFinite(v))b+='<path d="M'+x(v)+' 23l-6 -10h12Z" fill="#fff"/>';b+=a.map((z,i)=>'<text x="'+x(z)+'" y="'+(i%2?69:54)+'" text-anchor="middle" fill="#fff" font-size="10">'+n(z)+'</text>').join('');return '<svg viewBox="0 0 340 76" width="100%" style="background:#102c36;border-radius:8px">'+b+'</svg>'}
function thresholdTable(k,o){let a=limitsFor(k,o);if(!a)return '';let colors=k==="cloud"?[1,2,3,4,5]:k==="elong"?[6,1]:[6,5,4,3,2,1,0];return '<table style="width:100%;table-layout:fixed;border-collapse:collapse">'+(k==="cloud"?'<tr><td>0%</td><td><span class="crescentStatus" style="background:#39ef55;color:white;width:100%;display:inline-flex;justify-content:center;min-height:2.5em;align-items:center">'+tr(...L[0])+'</span></td></tr>':"")+a.slice(0,-1).map((z,i)=>'<tr><td style="padding:8px;border-bottom:1px solid #82919a55">'+n(z)+' – '+(i===a.length-2&&k!=="cloud"?tr("فأكثر","+"):n(a[i+1]))+'</td><td style="padding:5px"><span class="crescentStatus" style="background:'+C[colors[i]]+';display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:2.5em;box-sizing:border-box;color:'+([2,6].includes(colors[i])?"white":"#102c36")+'">'+tr(...L[colors[i]])+'</span></td></tr>').join('')+'</table>'}
let detailKey=null,returnScroll=0;
function metricScreen(o,k){let d=defs.find(a=>a[0]===k),v=present(o)[k],s=scoreFor(o,k);return '<h2 style="color:#c9a96d">'+tr(d[1],d[2])+'</h2><p>'+tr(d[5],d[6])+'</p>'+art(k,v,o)+'<div style="display:flex;align-items:center;gap:12px;margin:15px 0"><div style="flex:1;text-align:center;font-size:32px;font-weight:bold;color:'+C[k==="daz"?7:metricColor(s)]+'!important">'+n(v)+' <small style="font-size:14px">'+tr(d[3],d[4])+'</small></div><div style="flex:1;text-align:center;font-size:20px">'+(k==="daz"?'<span class="crescentStatus" style="background:#8b949e">'+tr("عامل مساعد","Supporting factor")+'</span>':scoreDescription(s))+'</div></div>'+band(k,v,o)+thresholdTable(k,o)+'<p><a href="https://aa.usno.navy.mil/faq/crescent" target="_blank" rel="noopener">'+tr("مرجع فلكي: رؤية الهلال","Astronomical reference: crescent visibility")+'</a></p>'}

function card(o,d){let key=d[0],v=present(o)[key],score=scoreFor(o,key),col=metricColor(score);if(key==="daz")col=7;
 return '<button class="crescentMetricCard" onclick="crescentExplain(\''+key+'\')"><span>'+tr(d[1],d[2])+'</span><span class="crescentIcon">'+art(key,v,o)+'</span><strong style="color:'+C[col]+'!important">'+n(v)+' <small>'+tr(d[3],d[4])+'</small></strong><span class="crescentStatus" style="background:'+C[col]+'">'+tr(...L[col])+'</span></button>'}
function explain(key){let d=defs.find(a=>a[0]===key),o=astro(date,coords().lat,coords().lon,false);if(!d||!o)return;let v=present(o)[key],s=scoreFor(o,key);document.getElementById("crescentExplanation").innerHTML='<button style="pointer-events:auto;width:auto;min-width:0;padding:5px 10px;font-size:12px;border:1px solid var(--gold);background:var(--panel)" onclick="crescentExplain(null)">'+tr("إغلاق الشرح","Close")+'</button><h3>'+tr(d[1],d[2])+'</h3>'+icon(key,v)+'<p>'+tr(d[5],d[6])+'</p><p>'+tr("القيمة المحسوبة","Calculated value")+': <b>'+n(v)+'</b> '+tr(d[3],d[4])+'</p>'+scoreDescription(s)+'<p><small>'+tr("الحدود اللونية من نموذج التطبيق المعتمد، وهي مؤشرات وليست أدلة قاطعة على الرؤية. تحتاج الأرقام القياسية إلى مراجعة وثائقها قبل عرضها.","Color thresholds belong to the app model and are not proof of visibility. Historical record references await verification before publication.")+'</small></p>';document.getElementById("crescentExplanation").hidden=false}
function diagram(o){
if(!o)return "";const g=o.g,S=g.sh,M=g.mh,delta=((M.azimuth-S.azimuth+540)%360)-180,altS=g.s0.altitude,altM=g.m0.altitude;
const col=["#ff8d63","#56dcff","#e3a0ff","#ffe052","#ffad35","#ffffff","#7aef82"],H=210,scale=Math.min(22,110/Math.max(1,altM,altS),48/Math.max(1,-altM,-altS)),dx=clamp(delta*12,-115,115),sx=137-dx/2,mx=137+dx/2,sy=H-altS*scale,my=H-altM*scale;
const txt=(x,y,v,c="#fff",size=12)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="middle">'+escape(v)+'</text>';
const line=(x,y,X,Y,c,d=false)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="1.5" '+(d?'stroke-dasharray="4 4"':'')+' fill="none"/>';
const arrow=(x,y,Y,c)=>line(x,y,x,Y,c)+'<path d="M'+(x-4)+' '+(y+Math.sign(Y-y)*6)+'L'+x+' '+y+'L'+(x+4)+' '+(y+Math.sign(Y-y)*6)+' M'+(x-4)+' '+(Y-Math.sign(Y-y)*6)+'L'+x+' '+Y+'L'+(x+4)+' '+(Y-Math.sign(Y-y)*6)+'" stroke="'+c+'" fill="none"/>';
const sun=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffbd48"/>';
// Bright limb direction projected onto local tangent plane, north/up toward zenith.
const da=delta*RAD,ma=M.altitude*RAD,sa=S.altitude*RAD,ex=-Math.cos(sa)*Math.sin(da),ey=Math.sin(sa)*Math.cos(ma)-Math.cos(sa)*Math.sin(ma)*Math.cos(da),angle=Math.atan2(-ey,ex)/RAD;
const moon=(x,y,r,rot)=>'<g transform="translate('+x+' '+y+') rotate('+rot+')"><circle r="'+r+'" fill="#344b58" stroke="#a4b4bd"/><path d="M0 '+(-r)+' A'+r+' '+r+' 0 0 1 0 '+r+' A'+Math.max(.001,r*Math.abs(1-2*o.illumination/100))+' '+r+' 0 0 '+(o.illumination<50?0:1)+' 0 '+(-r)+'Z" fill="#f7e6b9"/></g>';
const svg=(body,h)=>'<svg viewBox="0 0 360 '+h+'" width="100%" style="background:#102c36;border-radius:8px">'+body+'</svg>';
const hij=hd(civil(date)).replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)),greg=gd(date),time=o.lag>0?clockOnly(o.best):tr("غير متاح","Unavailable");
let b='<rect width="360" height="210" rx="8" fill="#253c50"/>'+txt(65,18,hij)+txt(65,35,greg)+txt(65,53,tr("أفضل وقت للرصد","Optimal viewing"))+txt(65,74,time,"#fff",16)+line(8,H,352,H,"#c9a96d")+txt(28,H-7,tr("الأفق","Horizon"))+line(sx,sy,mx,my,col[3],true)+txt((sx+mx)/2-40,(sy+my)/2-12,n(g.elong)+"°",col[3],15)+arrow(mx,my,H,col[1])+txt(mx+28,(my+H)/2,n(altM)+"°",col[1],14)+arrow(sx,sy,H,col[0])+txt(sx-30,(sy+H)/2,n(altS)+"°",col[0],14)+line(mx,my,268,my,col[2],true)+line(sx,sy,268,sy,col[2],true)+arrow(268,my,sy,col[2])+txt(313,(my+sy)/2-10,"ARCV",col[2],14)+txt(313,(my+sy)/2+10,n(g.arcv)+"°",col[2],16)+sun(sx,sy,12)+moon(mx,my,16,angle)+txt(sx,sy+25,tr("الشمس","Sun"))+txt(mx,my-22,tr("القمر","Moon"));
let e=sun(117,35,16)+moon(243,35,16,180)+line(117,35,180,165,col[3],true)+line(243,35,180,165,col[3],true)+'<path d="M157 118 A52 52 0 0 1 203 118" stroke="'+col[3]+'" stroke-width="2" fill="none"/>'+txt(180,103,n(g.elong)+"°",col[3],20)+txt(180,186,tr("الراصد","Observer"))+txt(117,65,tr("الشمس","Sun"))+txt(243,65,tr("القمر","Moon"));
const pt=(a,r)=>[180+r*Math.sin(a*RAD),135-r*Math.cos(a*RAD)];let p=pt(S.azimuth,98),q=pt(M.azimuth,98),u=pt(S.azimuth,54),v=pt(M.azimuth,54);
let c='<circle cx="180" cy="135" r="99" fill="#193440" stroke="#c9ad78"/>';for(let a=0;a<360;a+=5)c+=line(...pt(a,a%30===0?87:94),...pt(a,99),"#91a6b1");c+=line(180,36,180,234,"#607782",true)+line(81,135,279,135,"#607782",true)+txt(180,19,tr("شمال","N"))+txt(180,251,tr("جنوب","S"))+txt(310,139,tr("شرق","E"))+txt(50,139,tr("غرب","W"))+line(180,135,...p,col[4])+line(180,135,...q,col[5])+'<path d="M'+u.join(" ")+' A54 54 0 0 '+(delta>=0?1:0)+' '+v.join(" ")+'" stroke="'+col[6]+'" stroke-width="3" fill="none"/>'+sun(...p,6)+moon(...q,6,angle)+txt(180,125,tr("الراصد","Observer"))+txt(180,210,"DAZ "+n(g.daz)+"°",col[6],15)+txt(85,272,tr("سمت الشمس","Sun azimuth")+" "+n(S.azimuth)+"°",col[4])+txt(265,272,tr("سمت القمر","Moon azimuth")+" "+n(M.azimuth)+"°",col[5]);
let rows=[[tr("التاريخ الهجري","Hijri date"),hij],[tr("التاريخ الميلادي","Gregorian date"),greg],[tr("أفضل وقت للرصد","Optimal viewing"),time],[tr("ارتفاع الشمس","Sun altitude"),n(altS)+"°",col[0]],[tr("ارتفاع القمر","Moon altitude"),n(altM)+"°",col[1]],["ARCV",n(g.arcv)+"°",col[2]],[tr("البعد الزاوي (الاستطالة)","True elongation"),n(g.elong)+"°",col[3]],[tr("سمت الشمس","Sun azimuth"),n(S.azimuth)+"°",col[4]],[tr("سمت القمر","Moon azimuth"),n(M.azimuth)+"°",col[5]],["DAZ",n(g.daz)+"°",col[6]],[tr("عرض الهلال","Width"),n(o.width)+"′"],[tr("نسبة الإضاءة","Illumination"),n(o.illumination)+"%"],[tr("اتجاه قرني الهلال","Cusp axis"),n(((angle+90)%180+180)%180)+"°"],[tr("عمر الهلال","Age"),n(o.age)+" h"],[tr("مدة المكث","Lag"),n(o.lag)+" min"],[tr("الغطاء السحابي","Cloud cover"),n(weather?.cloud)+"%"],[tr("الرؤية الأفقية","Horizontal visibility"),n(weather?.visibility)+" km"]];
return svg(b,290)+'<p>'+tr("الارتفاعات الحقيقية دون الانكسار؛ الرسم مكبر توضيحيًا. عند عدم توفر وقت للرصد تُعرض مواضع الغروب.","True altitudes without refraction; diagram exaggerated. Sunset positions shown if no viewing time exists.")+'</p><h3>'+tr("البعد الزاوي الحقيقي (الاستطالة)","True angular separation")+'</h3>'+svg(e,195)+'<p>'+tr("الزاوية مكبرة توضيحيًا.","Angle exaggerated for clarity.")+'</p><h3>'+tr("السمت والاتجاه بالنسبة إلى الراصد","Azimuth and observer direction")+'</h3>'+svg(c,285)+'<table style="width:100%;table-layout:fixed;border-collapse:collapse;background:#102c36">'+rows.map((a,i)=>'<tr style="background:'+(i%2?"#1b3741":"#102c36")+';color:'+(a[2]||"#fff")+'"><td style="padding:9px">'+escape(a[0])+'</td><td style="padding:9px;text-align:center" dir="ltr">'+escape(a[1])+'</td></tr>').join("")+'</table>';
}
function mapPanel(){return '<div dir="ltr"><button onclick="crescentMap(-1)">−</button> <button onclick="crescentMap(1)">+</button> <button onclick="crescentMap(0)">↻</button><canvas id="crescentWorld" width="720" height="360" style="width:100%;background:#8b949e;touch-action:pan-y" onclick="crescentMapPoint(event)"></canvas></div><p id="crescentMapProgress"></p><div id="crescentMapResult"></div><p>'+tr("خريطة حسابية فلكية فقط؛ التوقيت المحلي الشمسي التقريبي لكل نقطة. الرمادي: غير محسوب أو غير متاح.","Astronomical model only; approximate local solar date at each point. Grey: pending or unavailable.")+'</p>'}
let mapZoom=1,mapLat=0,mapLon=0,mapRun=0;
window.crescentMap=function(z){mapZoom=z===0?1:clamp(mapZoom*Math.pow(2,z),1,16);if(z===0){mapLat=0;mapLon=0}let cv=document.getElementById("crescentWorld");if(!cv)return;let ctx=cv.getContext("2d"),run=++mapRun,d=date,step=mapZoom===1?5:mapZoom<=4?2:1,span=360/mapZoom,top=clamp(mapLat+90/mapZoom,-90+180/mapZoom,90),left=mapLon-span/2,cols=Math.ceil(span/step),rows=Math.ceil(180/mapZoom/step),i=0;ctx.fillStyle=C[7];ctx.fillRect(0,0,720,360);cv.dataset.left=left;cv.dataset.top=top;cv.dataset.span=span;function batch(){if(run!==mapRun||!cv.isConnected)return;for(let k=0;k<12&&i<cols*rows;k++,i++){let x=i%cols,y=Math.floor(i/cols),lat=clamp(top-(y+.5)*step,-89,89),lon=((left+(x+.5)*step+540)%360)-180,o=astro(d,lat,lon,true,lon/15);ctx.fillStyle=C[metricColor(o?.astro)];ctx.fillRect(x*step/span*720,y*step/span*720,step/span*720+1,step/span*720+1)}let p=document.getElementById("crescentMapProgress");if(p)p.textContent=Math.round(i/(cols*rows)*100)+"%";if(i<cols*rows)setTimeout(batch,0);else{ctx.strokeStyle="#ffffff55";for(let a=-180;a<=180;a+=30){let x=(a-left)/span*720;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,360);ctx.stroke()}for(let a=-90;a<=90;a+=30){let y=(top-a)/span*720;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(720,y);ctx.stroke()}let c=coords(),x=(c.lon-left)/span*720,y=(top-c.lat)/span*720;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill()}}batch()};
window.crescentMapPoint=function(e){let cv=e.currentTarget,b=cv.getBoundingClientRect(),span=+cv.dataset.span;if(!span)return;let lon=((+cv.dataset.left+(e.clientX-b.left)/b.width*span+540)%360)-180,lat=clamp(+cv.dataset.top-(e.clientY-b.top)/b.height*span/2,-89,89);mapLat=lat;mapLon=lon;let o=astro(date,lat,lon,false,lon/15),el=document.getElementById("crescentMapResult");if(!o){el.textContent=tr("غير قابل للتقييم","Unavailable");return}el.innerHTML='<p dir="ltr">'+n(lat)+', '+n(lon)+' · '+n(o.astro)+'%</p>'+defs.map(d=>'<p>'+tr(d[1],d[2])+': '+n(["cloud","visibility"].includes(d[0])?null:present(o)[d[0]])+' '+tr(d[3],d[4])+'</p>').join("");};
function legendPanel(){let colors=["#006b30","#269b38","#91cf65","#f1d34c","#e6a323","#ed792b","#df3030","#8b949e"];return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch">'+colors.map((c,i)=>'<div dir="ltr" style="display:flex;align-items:center;justify-content:center;font-weight:bold;min-height:52px">'+["90–100%","75–&lt;90%","50–&lt;75%","35–&lt;50%","20–&lt;35%","1–&lt;20%","0–&lt;1%","—"][i]+'</div><div style="display:flex;align-items:center;justify-content:center;text-align:center;min-height:52px;border-radius:8px;background:'+c+';color:'+([0,1,6].includes(i)?"#fff":"#102c36")+'">'+tr(...L[i])+'</div>').join("")+'</div>'}
function sections(o){
 let r=[],add=(ar,en,body)=>r.push('<details class="crescentAccordion"><summary>'+tr(ar,en)+'</summary><div>'+body+'</div></details>');
 const times=[["شروق الشمس","Sunrise",o.sunrise],["غروب الشمس","Sunset",o.sunset],["شروق القمر","Moonrise",o.moonrise],["غروب القمر","Moonset",o.moonset],["أفضل وقت للرصد","Optimal viewing",o.lag>0?o.best:null],["الاقتران","Conjunction",o.conjunction]];
 add("المواقيت الفلكية","Astronomical times",'<h3>'+hd(civil(date))+'</h3><p dir="ltr">'+gd(date)+'</p><table style="width:100%;table-layout:fixed;border-collapse:collapse">'+times.map((a,i)=>'<tr style="background:'+(i%2?"#82919a22":"transparent")+';color:'+(i===4?"#c9a96d":"inherit")+'"><td style="padding:10px 5px;font-size:1rem!important;white-space:normal">'+tr(a[0],a[1])+'</td><td style="padding:10px 5px;font-size:1rem!important;line-height:1.6;white-space:normal;overflow-wrap:anywhere;text-align:end">'+(i===5&&a[2]!=null?'<div>'+hd(civil(lday(a[2])))+'</div><div dir="ltr">'+gd(lday(a[2]))+'</div>':"")+'<span dir="ltr" style="font-size:1rem!important">'+clockOnly(a[2])+'</span></td></tr>').join("")+'</table><p>'+tr("مدة المكث","Moon lag")+': '+n(o.lag)+' '+tr("دقيقة","min")+'</p>');
 add("معايير إمكانية الرؤية العشرة","Ten visibility criteria",'<div class="crescentCards">'+defs.map(d=>card(o,d)).join('')+'</div><div id="crescentExplanation" hidden></div>');
 add("موقع القمر والشمس بالنسبة إلى الأفق","Moon and Sun against the horizon",diagram(o));
 add("خريطة الرؤية العالمية","Global astronomical visibility map",mapPanel());
 add("دلالات ألوان التقييم الرئيسي والفلكي لإمكانية رؤية هلال بداية الشهر","Colour meanings for overall and astronomical new-month crescent visibility",legendPanel()+'<h3>'+tr("الأوزان الفلكية","Astronomical weights")+'</h3><table style="width:100%">'+[[ "عرض الهلال","Crescent width",25],["فرق الارتفاع","ARCV",25],["المكث","Lag",20],["العمر","Age",20],["الارتفاع","Altitude",10],["الاستطالة والإضاءة وفرق السمت","Elongation, illumination and DAZ",0]].map(x=>'<tr><td>'+tr(x[0],x[1])+'</td><td dir="ltr">'+x[2]+'%</td></tr>').join("")+'</table><p>'+tr("التقييم الفلكي: 60% من المتوسط المرجح و40% من أضعف معيار موزون، ثم تطبق السقوف المعتمدة.","Astronomical score: 60% weighted mean and 40% weakest weighted criterion, subject to approved caps.")+'</p><h3>'+tr("تأثير الطقس","Weather effect")+'</h3><p>'+tr("الغطاء السحابي 60% والرؤية الأفقية 40%. تضرب النتيجة الفلكية في تقييم الطقس وتقسم على 100، مع تطبيق السقوف. عند نقص بيانات الطقس يبقى التقييم الفلكي مؤقتًا.","Cloud cover 60%, horizontal visibility 40%. Multiply astronomical and weather scores and divide by 100, subject to caps. Missing weather leaves a provisional astronomical score.")+'</p><p>'+tr("نسب إمكانية الرؤية تقديرية وليست قطعية، إلا أنها توفر مؤشرًا استدلاليًا جيدًا على إمكانية رؤية الهلال. وتظل الرؤية الفعلية متأثرة بعوامل عدة، من أهمها موقع الراصد، وصفاء الأجواء، ومدى التلوث الضوئي، وحدّة البصر، وخبرة الراصد في استهلال الأهلة.","Visibility scores are estimates, not certainties. They provide a useful indication of crescent visibility. Actual sighting depends on observer location, atmospheric clarity, light pollution, visual acuity and crescent-observation experience.")+'</p>');
 add("تعديل بداية الشهر الهجري","Adjust Hijri month start",monthSettings(o));
 add("إعدادات الاستهلال","Crescent settings",settings());
 return r.join('')
}
function monthSettings(o){let names=[["astronomical","بداية الشهر الهجري فلكيًا","Astronomical month start"],["sighting","بداية الشهر الهجري بالرؤية","Visible crescent month start"],["office","بداية الشهر الهجري بحسب موقع مكتب السيد السيستاني","Sistani office website"],["manual","بداية الشهر الهجري بإدخال يدوي","Manual month start"]];
 return '<div class="crescentMethods">'+names.map(([v,ar,en])=>'<label class="crescentMethod"><input type="radio" name="crescentMethod" value="'+v+'" '+(cfg.monthChoice===v?"checked":"")+' onchange="crescentSetChoice(this.value)"><b>'+tr(ar,en)+'</b></label>').join('')+'</div><p class="crescentWarning">'+tr("يُحفظ الاختيار؛ التغيير التلقائي للشهور لم يُفعّل بعد، إلى أن يتوفر إعلان رسمي قابل للتحقق وتُختبر شروط 29/30 يومًا.","Selection is saved. Automatic month changes are disabled until an authoritative verified feed and 29/30-day checks are ready.")+'</p><label><input type="checkbox" '+(cfg.useWeather?"checked":"")+' onchange="crescentSetWeather(this.checked)">'+tr("اعتبار حالة الطقس في تقييم الرؤية","Include weather in visibility scores")+'</label><p>'+tr("شرط الرؤية المعتمد: 51% في نطاق اتحاد الأفق.","Visibility threshold: 51% in the shared-horizon region.")+'</p><p><b>'+tr("تصحيح الرزنامة يدويًا","Manual calendar correction")+'</b></p><input id="crescentManualDate" type="date" value="'+date+'"><button onclick="crescentManualApply()">'+tr("اعتماد أول يوم للشهر المحدد","Set first day of selected month")+'</button><p class="crescentWarning">'+tr("سيُرفض الإدخال إذا نتج عنه شهر أقل من 29 يومًا أو أكثر من 30 يومًا. ويحفظ ضمن سجل تعديلات الرزنامة.","Any correction making a month shorter than 29 or longer than 30 days is rejected and changes are recorded.")+'</p>'}
function settings(){return '<p><label><input type="radio" name="crescentLoc" '+(cfg.usePrayerLocation?"checked":"")+' onchange="crescentSetLoc(true)">'+tr("اعتماد موقع التطبيق","Use prayer app location")+'</label></p><p><label><input type="radio" name="crescentLoc" '+(!cfg.usePrayerLocation?"checked":"")+' onchange="crescentSetLoc(false)">'+tr("موقع مستقل","Separate location")+'</label></p>'+(!cfg.usePrayerLocation?'<p>'+tr("خط العرض","Latitude")+' <input id="crescentLat" type="number" step=".0001" min="-89" max="89" value="'+escape(cfg.lat)+'"></p><p>'+tr("خط الطول","Longitude")+' <input id="crescentLon" type="number" step=".0001" min="-180" max="180" value="'+escape(cfg.lon)+'"></p><button onclick="crescentSaveLoc()">'+tr("حفظ الموقع","Save location")+'</button>':'')+'<p><label><input type="checkbox" '+(cfg.useWeather?"checked":"")+' onchange="crescentSetWeather(this.checked)">'+tr("اعتبار حالة الطقس","Include weather")+'</label></p><button onclick="crescentReset()">'+tr("استعادة الافتراضي","Restore defaults")+'</button>'}
function summary(o){
 let withW=cfg.useWeather&&weather!=null,combined=withW?Math.min(o.astro*weather.score/100,cfg.useWeather&&weather.cloud>0?89:100):o.astro,hasData=!cfg.useWeather||weather!=null;
 return '<div class="crescentHeadline">'+'<div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-direction:row-reverse">'+phaseGraphic(o.phase,true)+'<div><div style="color:var(--gold);font-weight:bold;font-size:1.2rem">'+new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW",{timeZone:"UTC",weekday:"long"}).format(new Date(date+"T12:00:00Z"))+'</div><h3>'+hd(civil(date))+'</h3><p>'+new Intl.DateTimeFormat(prefs.lang==="en"?"en-GB":"ar-KW-u-nu-latn",{timeZone:"UTC",day:"numeric",month:"long",year:"numeric"}).format(new Date(date+"T12:00:00Z"))+'</p></div></div><div class="crescentScores" style="display:flex;flex-wrap:wrap"><div style="flex:1;order:2">'+tr("فلكيًا","Astronomical")+'<strong style="color:'+C[metricColor(o.astro)]+'">'+Math.round(o.astro)+'%</strong>'+scoreDescription(o.astro)+'</div><div style="flex:1;order:3">'+tr("حالة الطقس","Weather")+'<strong style="color:'+C[metricColor(weather?weather.score:null)]+'">'+(weather?Math.round(weather.score)+"%":weatherBusy?"…":"—")+'</strong>'+(weather?scoreDescription(weather.score):'<span class="crescentStatus" style="background:'+C[7]+'">'+tr("غير متاح","Unavailable")+'</span>')+'</div><div style="flex:0 0 100%;order:1">'+tr("نسبة إمكانية رؤية الهلال","Crescent visibility score")+'<div style="display:flex;align-items:center;gap:12px"><strong style="flex:1;font-size:2.5rem;color:'+C[metricColor(combined)]+'">'+Math.round(combined)+'%</strong><div style="flex:1;font-size:1.2rem">'+scoreDescription(combined)+'</div></div>'+'</div></div>'+(hasData?"":'<p class="crescentWarning">'+tr("النتيجة المعروضة فلكية مؤقتة؛ لم تتوفر بيانات الطقس لاستكمال التقييم.","Astronomical-only provisional result; weather data unavailable.")+'</p>')+'</div>'}
function render(){
 if(page!==5)return;
 let c=coords(),en=prefs.lang==="en",month=monthStart(date),first=civil(month),selected=astro(date,c.lat,c.lon,false);
 let monthName=new Intl.DateTimeFormat(en?"en-GB-u-ca-islamic-civil":"ar-KW-u-ca-islamic-civil-nu-arab",{timeZone:"UTC",month:"long",year:"numeric"}).format(new Date(first+offsetOn(first)*DAY));
 let head='<section id="crescentApp"><style>.crescentMetricCard{display:grid!important;grid-template-rows:2.5em 100px 2em 3em;grid-template-columns:minmax(0,1fr);justify-items:stretch;text-align:center;align-items:center;min-height:220px}.crescentMetricCard .crescentStatus{display:flex;align-items:center;justify-content:center;min-height:3em;width:100%;box-sizing:border-box}.crescentIcon{width:100%!important;max-width:none!important;display:block!important}.crescentIcon svg{height:100px;width:100%}.crescentMetricCard>span,.crescentMetricCard>strong{width:100%;text-align:center;box-sizing:border-box}.crescentAccordion summary{font-size:1.15rem;padding:16px 8px}</style><h2>'+tr("الاستهلال","Crescent observation")+'</h2>';
 if(detailKey&&selected){$('feature').innerHTML='<section id="crescentApp"><div style="position:sticky;top:4px;z-index:5;height:0;text-align:end;pointer-events:none"><button class="crescentCompactBack" onclick="crescentExplain(null)">'+tr("العودة","Back")+'</button></div>'+defs.map(d=>'<section id="crescent-metric-'+d[0]+'" style="scroll-margin-top:36px;padding:16px 0;border-bottom:2px solid #c9a96d">'+metricScreen(selected,d[0])+'</section>').join("")+'</section>';return;}
 if(pane==="calendar"){
   let length=daysInMonth(date);length=Math.min(31,Math.max(1,length));let dates=[],weekHeader=[];
   for(let i=0;i<7;i++){let wd=(en?1+i:i)%7;let sample=Date.UTC(2026,0,4+wd);weekHeader.push('<span>'+new Intl.DateTimeFormat(en?"en-GB":"ar-KW-u-nu-latn",{timeZone:"UTC",weekday:"short"}).format(sample)+'</span>')}
   let startWeek=new Date(first).getUTCDay();if(en)startWeek=(startWeek+6)%7;
   for(let z=0;z<startWeek;z++)dates.push('<span></span>');
   for(let j=0;j<length;j++){let v=first+j*DAY,dd=iso(v),obj=astro(dd,c.lat,c.lon,true),h=savedMonth(dd),today=dd===lday(Date.now()),windowDay=j>=length-2||j<2;
      dates.push('<button class="crescentCell '+(today?"crescentToday":"")+'" onclick="crescentOpenDay(\''+dd+'\')"><b>'+(en?h.d:String(h.d).replace(/[0-9]/g,c=>"٠١٢٣٤٥٦٧٨٩"[+c]))+'</b>'+phaseGraphic(obj?.phase??0,false)+'<small dir="ltr">'+(en?new Date(v).getUTCDate()+'/'+(new Date(v).getUTCMonth()+1):(new Date(v).getUTCMonth()+1)+'/'+new Date(v).getUTCDate())+'</small>'+(windowDay&&obj?'<i style="background:'+C[metricColor(obj.astro)]+'"></i>':'')+'</button>')}
   head+='<div class="crescentMonthNav" dir="ltr" style="direction:ltr!important;flex-direction:row!important"><button onclick="crescentMonth('+(en?-1:1)+')">‹</button><b style="font-size:clamp(1.35rem,4vw,1.8rem);color:var(--gold);text-align:center">'+escape(monthName)+'</b><button onclick="crescentMonth('+(en?1:-1)+')">›</button></div><div class="crescentGrid" dir="'+(en?"ltr":"rtl")+'">'+weekHeader.join("")+dates.join("")+'</div><button onclick="crescentToday()">'+tr("اليوم","Today")+'</button><p class="crescentNote">'+tr("طور القمر محسوب وقت الغروب المحلي لكل يوم.","Moon phase is calculated at each day's local sunset.")+'</p>';
 }else{
   head+='<div class="crescentMonthNav"><button onclick="crescentStep(-1)">'+(en?"‹":"‹")+'</button><button onclick="crescentStep(1)">'+(en?"›":"›")+'</button></div><div style="display:flex;justify-content:space-between;gap:8px;margin:8px 0"><button style="border:1px solid #c9a96d;flex:1" onclick="crescentLocationPicker()">⌖ '+escape(cfg.usePrayerLocation?prefs.name:n(selected.lat)+", "+n(selected.lon))+'</button><button style="border:1px solid #c9a96d;flex:1" onclick="crescentCalendar()">▦ '+tr("العودة إلى التقويم","Back to calendar")+'</button></div>';
   if(selected)head+=summary(selected)+sections(selected);else head+='<p>'+tr("الحسابات غير متاحة للموقع والتاريخ المختارين.","Astronomical results unavailable for this location and date.")+'</p>';
 }
 $('feature').innerHTML=head+'</section>';let mp=document.getElementById("crescentWorld");if(mp){let det=mp.closest("details");det.addEventListener("toggle",()=>{if(det.open)window.crescentMap(0)})}
}
function showDay(d){detailKey=null;date=d;pane="details";weather=null;render();let c=coords(),o=astro(date,c.lat,c.lon,false);if(o&&cfg.useWeather)requestWeather(o)}
window.crescentLocationPicker=()=>{let a=document.querySelectorAll(".crescentAccordion");if(a[6]){a[6].open=true;a[6].scrollIntoView({block:"start"})}};
window.crescentOpenDay=showDay;
window.crescentToday=()=>{date=lday(Date.now());pane="calendar";render()};
window.crescentCalendar=()=>{detailKey=null;pane="calendar";render();$("pageScroll").scrollTop=0};
window.crescentMonth=n=>{let m=monthStart(date),v=n>0?civil(m)+daysInMonth(m)*DAY:civil(m)-DAY;date=monthStart(iso(v));weather=null;pane="calendar";render()};
window.crescentStep=n=>showDay(iso(civil(date)+n*DAY));
window.crescentExplain=key=>{if(key){returnScroll=$("pageScroll").scrollTop;detailKey=key;render();document.getElementById("crescent-metric-"+key)?.scrollIntoView({block:"start",behavior:"instant"})}else{detailKey=null;render();let a=document.querySelectorAll(".crescentAccordion");if(a[1])a[1].open=true;$("pageScroll").scrollTop=returnScroll}};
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