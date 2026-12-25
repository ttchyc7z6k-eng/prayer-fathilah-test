// Evening astronomy and weather functions copied verbatim from App/crescent.js.
const A=require('../App/vendor/astronomy.js'),DAY=86400000,RAD=Math.PI/180,MOON_KM=1737.4;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),iso=d=>new Date(d).toISOString().slice(0,10),civil=d=>Date.parse(d+'T00:00:00Z');
const localDay=(t,zone)=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
function moonEngine(zone){
 const lday=d=>localDay(d,zone);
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
function weatherScore(cloud,vis,width=0){
 let cs=cloud===0?100:interpolate(cloud,[[0,89],[20,75],[40,50],[60,35],[80,20],[100,1]]);
 let vs=interpolate(vis,[[0,0],[.1,1],[.5,20],[1,35],[3,50],[5,75],[7,90],[10,100]]);
 let vc=vs;
 let wc=cloud>80?52-(cloud-80)*47/20:cloud>0?89:100;
 let relief=interpolate(width,[[.5,0],[1,.25],[1.5,.5],[2,.75],[3,1]])*clamp((vis-1)/9,0,1);vc+=(100-vc)*relief;vs+=(100-vs)*relief;return clamp(Math.min(cs*.6+vs*.4,vc,wc),0,100)}

 return {astro,weatherScore};
}
const monthAr=['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذي القعدة','ذي الحجة'];
const monthEn=['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Ula','Jumada al-Akhirah','Rajab','Shaban','Ramadan','Shawwal','Dhu al-Qadah','Dhu al-Hijjah'];
const hijriFmt=new Intl.DateTimeFormat('en-GB-u-ca-islamic-civil-nu-latn',{timeZone:'UTC',month:'numeric',day:'numeric'});
function hijri(day,offset){
 const parts=hijriFmt.formatToParts(new Date(civil(day)+offset*DAY));
 return {m:+parts.find(x=>x.type==='month').value,d:+parts.find(x=>x.type==='day').value};
}
function visibleScore(o,weather,withWeather,weatherScore){
 if(!o||!Number.isFinite(o.astro))return null;
 if(!withWeather)return Math.round(o.astro);
 if(!weather||!Number.isFinite(weather.cloud)||!Number.isFinite(weather.visibility))return null;
 return Math.round(Math.min(o.astro*weatherScore(weather.cloud,weather.visibility,o.width)/100,weather.cloud>0?89:100));
}
function forecastPayload(day,h,score,p){
 if(!Number.isFinite(score)||score<51||score>100||![29,30].includes(h.d))return null;
 const ar=p.lang==='ar',name=(ar?monthAr:monthEn)[h.m%12];
 const title=ar?'إمكانية رؤية الهلال':'Crescent visibility forecast';
 const body=ar?'إمكانية رؤية هلال شهر '+name+' عند الغروب هذا اليوم: '+String(score).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d])+'٪\nوإذا ثبت يكون غداً هو غرة شهر '+name+'.': 'Visibility of the '+name+' crescent at sunset today: '+score+'%.\nIf sighting is confirmed, tomorrow will be the first of '+name+'.';
 return {id:'forecast:'+day,title,body,view:'moon'};
}
const skyCache=new Map(),forecasts=new Map(),pending=new Map();
async function weatherFor(o,now){
 const k=o.lat.toFixed(2)+','+o.lon.toFixed(2),v=forecasts.get(k);
 let data=v?.data;
 if(!v||now-v.at>1800000){
  if(!pending.has(k))pending.set(k,(async()=>{
   try{
    const url='https://api.open-meteo.com/v1/forecast?latitude='+encodeURIComponent(o.lat)+'&longitude='+encodeURIComponent(o.lon)+'&hourly=cloud_cover,visibility&forecast_days=2&timezone=UTC&timeformat=unixtime';
    const res=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error();
    const arr=(await res.json()).hourly;
    if(!Array.isArray(arr?.time)||!arr.time.length||!Array.isArray(arr.cloud_cover)||!Array.isArray(arr.visibility))throw Error();
    forecasts.set(k,{at:now,data:arr});return arr;
   }catch{forecasts.set(k,{at:now,data:null});return null}
   finally{pending.delete(k)}
  })());
  data=await pending.get(k);
 }
 if(!data)return null;
 let i=data.time.reduce((best,t,j)=>Math.abs(t*1000-o.best)<Math.abs(data.time[best]*1000-o.best)?j:best,0);
 const cloud=data.cloud_cover[i],vis=data.visibility[i];
 if(Math.abs(data.time[i]*1000-o.best)>5400000||!Number.isFinite(cloud)||!Number.isFinite(vis))return null;
 return {cloud,visibility:vis/1000};
}
async function forecastEvent(p,now,getWeather=weatherFor){
 if(!p.crescentForecast)return null;
 const day=localDay(now,p.zone),h=hijri(day,p.hijriOffset);
 // No alerts for a waxing/waning Moon outside the two candidate evenings.
 if(h.d!==29&&h.d!==30)return null;
 const hour=+new Intl.DateTimeFormat('en-GB',{timeZone:p.zone,hour:'2-digit',hourCycle:'h23'}).format(new Date(now));
 if(hour<10)return null;
 const k=[day,p.lat,p.lon,p.zone].join('/');
 let x=skyCache.get(k);
 if(!x){const e=moonEngine(p.zone);x={o:e.astro(day,p.lat,p.lon,false),weatherScore:e.weatherScore};skyCache.set(k,x);if(skyCache.size>2000)skyCache.delete(skyCache.keys().next().value)}
 const {o,weatherScore}=x;
 // Require a new crescent after conjunction, positive lag, and notification before sunset.
 if(!o||o.conjunction==null||o.conjunction>=o.sunset||!(o.lag>0)||!(o.phase>=0&&o.phase<90)||now>=o.sunset||o.astro<50.5)return null;
 const weather=p.crescentWeather?await getWeather(o,now):null;
 const score=visibleScore(o,weather,p.crescentWeather,weatherScore),payload=forecastPayload(day,h,score,p);
 return payload?{...payload,expires:o.sunset}:null;
}
module.exports={moonEngine,visibleScore,forecastPayload,forecastEvent,hijri};
