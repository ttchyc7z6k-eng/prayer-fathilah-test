// Uses the same bundled Astronomy Engine as the crescent screen.
const A=require('../App/vendor/astronomy.js');
const DAY=86400000,MIN=60000,globalCache=new Map(),localCache=new Map();
function globalWindow(now){
 const day=new Date(now).toISOString().slice(0,10);
 if(globalCache.has(day))return globalCache.get(day);
 const date=new Date(Date.parse(day+'T00:00:00Z')-2*DAY);
 const solar=A.SearchGlobalSolarEclipse(date);
 let lunar=A.SearchLunarEclipse(date);
 // Penumbral-only lunar eclipses are not included in the visible umbral rule.
 while(lunar&&lunar.sd_partial<=0&&lunar.peak.date.getTime()<now+2*DAY)lunar=A.NextLunarEclipse(lunar.peak);
 const within=e=>e&&Math.abs(e.peak.date.getTime()-Date.parse(day+'T00:00:00Z'))<3*DAY;
 const result={solar:within(solar)?solar:null,lunar:within(lunar)&&lunar.sd_partial>0?lunar:null};
 globalCache.set(day,result);if(globalCache.size>5)globalCache.delete(globalCache.keys().next().value);
 return result;
}
function above(body,obs,t){
 const eq=A.Equator(body,new Date(t),obs,true,true),h=A.Horizon(new Date(t),obs,eq.ra,eq.dec,'normal');
 return h.altitude>=0;
}
function horizonEvent(body,obs,direction,start,end){
 const r=A.SearchRiseSet(body,obs,direction,new Date(start),Math.max(0,(end-start)/DAY));
 const t=r?.date.getTime();return Number.isFinite(t)&&t>=start&&t<end?t:null;
}
function visibleSegment(body,obs,start,end,aboveStart){
 let first=aboveStart?start:horizonEvent(body,obs,+1,start,end);
 if(first===null||!(first<end))return null;
 const stop=horizonEvent(body,obs,-1,first+1000,end);
 return {start:first,end,visibleEnd:stop??end};
}
function eclipseEvents(p,now){
 if(!p.eclipse)return [];
 const day=new Date(now).toISOString().slice(0,10),key=[day,p.lat,p.lon].join('/');
 let saved=localCache.get(key);
 if(saved)return saved.map(e=>message(e,p));
 const win=globalWindow(now),obs=new A.Observer(p.lat,p.lon,0),events=[];
 if(win.solar){
  const globalPeak=win.solar.peak.date.getTime();
  const local=A.SearchLocalSolarEclipse(new Date(globalPeak-2*DAY),obs),peak=local.peak.time.date.getTime();
  if(Math.abs(peak-globalPeak)<12*3600000){
   const start=local.partial_begin.time.date.getTime(),end=local.partial_end.time.date.getTime();
   const segment=visibleSegment(A.Body.Sun,obs,start,end,local.partial_begin.altitude>0);
   if(segment)events.push({...segment,kind:'solar',peak:globalPeak});
  }
 }
 if(win.lunar){
  const peak=win.lunar.peak.date.getTime(),start=peak-win.lunar.sd_partial*MIN,end=peak+win.lunar.sd_partial*MIN;
  const segment=visibleSegment(A.Body.Moon,obs,start,end,above(A.Body.Moon,obs,start));
  if(segment)events.push({...segment,kind:'lunar',peak});
 }
 localCache.set(key,events);if(localCache.size>2000)localCache.delete(localCache.keys().next().value);
 return events.map(e=>message(e,p));
}
function duration(ms,ar){
 const total=Math.max(1,Math.round(ms/MIN)),h=Math.floor(total/60),m=total%60;
 const d=n=>String(n).replace(/[0-9]/g,x=>'٠١٢٣٤٥٦٧٨٩'[+x]);
 if(!ar)return [h?h+'h':'',m?m+'min':''].filter(Boolean).join(' ');
 const hh=h===1?'ساعة':h===2?'ساعتان':h?d(h)+' ساعات':'';
 const mm=m===1?'دقيقة':m===2?'دقيقتان':m?d(m)+(m<11?' دقائق':' دقيقة'):'';
 return [hh,mm].filter(Boolean).join(' و');
}
function message(e,p){
 const ar=p.lang==='ar',solar=e.kind==='solar',name=ar?(solar?'الكسوف':'الخسوف'):(solar?'Solar eclipse':'Lunar eclipse');
 const time=t=>new Intl.DateTimeFormat('en-GB',{timeZone:p.zone,hour:'2-digit',minute:'2-digit',hour12:p.clock==='12'}).format(t).replace(/am/i,ar?'ص':'AM').replace(/pm/i,ar?'م':'PM');
 const localDay=t=>new Intl.DateTimeFormat('en-CA',{timeZone:p.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
 const endTime=time(e.end)+(localDay(e.end)!==localDay(e.start)?(ar?' (اليوم التالي)':' (next day)'):'');
 const dur=duration(e.end-e.start,ar),visibleEnd=e.visibleEnd<e.end-60000;
 let body=ar?'يبدأ '+name+' المحلي بعد ١٥ دقيقة، الساعة '+time(e.start)+'.\nالمدة حتى الانجلاء: '+dur+'، والانجلاء الساعة '+endTime+'.':name+' begins locally in 15 minutes, at '+time(e.start)+'.\nDuration until eclipse ends: '+dur+'; ends at '+endTime+'.';
 if(visibleEnd)body+=ar?'\nتنتهي إمكانية الرصد محلياً عند غروب القرص الساعة '+time(e.visibleEnd)+'.':'\nLocal visibility ends when the disc sets at '+time(e.visibleEnd)+'.';
 if(solar)body+=ar?'\nلا تنظر إلى الشمس مباشرة دون حماية خاصة بالكسوف.':'\nDo not look directly at the Sun without eclipse-rated eye protection.';
 return {id:'eclipse:'+e.kind+':'+Math.round(e.peak/MIN),at:e.start-15*MIN,title:ar?(solar?'كسوف الشمس':'خسوف القمر'):name,body,view:'moon',start:e.start,end:e.end,visibleEnd:e.visibleEnd};
}
module.exports={eclipseEvents,message,visibleSegment,duration};
