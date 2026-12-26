/* Shared local eclipse geometry; Astronomy Engine, same inputs as the push service. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./vendor/astronomy.js'));
 else root.KitabanEclipse=factory(root.Astronomy);
})(typeof globalThis!=='undefined'?globalThis:this,function(A){
 'use strict';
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
function eclipseGeometry(p,now){
 const day=new Date(now).toISOString().slice(0,10),key=[day,p.lat,p.lon].join('/');
 let saved=localCache.get(key);
 if(saved)return saved;
 const win=globalWindow(now),obs=new A.Observer(p.lat,p.lon,0),events=[];
 if(win.solar){
  const globalPeak=win.solar.peak.date.getTime();
  const local=A.SearchLocalSolarEclipse(new Date(globalPeak-2*DAY),obs),peak=local.peak.time.date.getTime();
  if(Math.abs(peak-globalPeak)<12*3600000){
   const start=local.partial_begin.time.date.getTime(),end=local.partial_end.time.date.getTime();
   const segment=visibleSegment(A.Body.Sun,obs,start,end,local.partial_begin.altitude>0);
   if(segment)events.push({...segment,kind:'solar',type:local.kind,peak,globalPeak,clearing:local.total_end?local.total_end.time.date.getTime():peak,contactStart:start});
  }
 }
 if(win.lunar){
  const peak=win.lunar.peak.date.getTime(),start=peak-win.lunar.sd_partial*MIN,end=peak+win.lunar.sd_partial*MIN;
  const segment=visibleSegment(A.Body.Moon,obs,start,end,above(A.Body.Moon,obs,start));
  if(segment)events.push({...segment,kind:'lunar',type:win.lunar.kind,peak,globalPeak:peak,clearing:peak+win.lunar.sd_total*MIN,contactStart:start});
 }
 localCache.set(key,events);if(localCache.size>2000)localCache.delete(localCache.keys().next().value);
 return events;
}
return {eclipseGeometry,visibleSegment};
});
