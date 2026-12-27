/* Moon and eclipse geometry powered by the same Astronomy Engine as Kitaban.
   All celestial positions are topocentric, with independent true azimuth/altitude. */
const eclipseCache=new Map(),globalEclipseCache=new Map();
function apparent(body,obs,t){
 const date=new Date(t),eq=Astro.Equator(body,date,obs,true,true),h=Astro.Horizon(date,obs,eq.ra,eq.dec,'normal');
 return {az:h.azimuth*RAD,alt:h.altitude*RAD,dist:eq.dist,ra:eq.ra,dec:eq.dec}
}
function celestialVector(az,alt){return [Math.sin(az)*Math.cos(alt),-Math.cos(az)*Math.cos(alt),Math.sin(alt)]}
const dot3=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),length3=a=>Math.hypot(...a);
function separation(a,b){return Math.acos(clamp(dot3(celestialVector(a.az,a.alt),celestialVector(b.az,b.alt)),-1,1))}
function overlapArea(r,R,d){
 if(d>=r+R)return 0;if(d<=Math.abs(R-r))return Math.min(1,R*R/(r*r));
 const a=Math.acos(clamp((d*d+r*r-R*R)/(2*d*r),-1,1)),b=Math.acos(clamp((d*d+R*R-r*r)/(2*d*R),-1,1));
 return clamp((r*r*a+R*R*b-.5*Math.sqrt(Math.max(0,(-d+r+R)*(d+r-R)*(d-r+R)*(d+r+R))))/(Math.PI*r*r))
}
function eclipseEvents(t,loc){
 const utc=new Date(t).toISOString().slice(0,10),key=utc+'|'+loc.lat+'|'+loc.lon;if(eclipseCache.has(key))return eclipseCache.get(key);
 let globals=globalEclipseCache.get(utc);const day=Date.parse(utc+'T00:00:00Z');
 if(!globals){
  const start=new Date(day-2*D),solar=Astro.SearchGlobalSolarEclipse(start),lunar=Astro.SearchLunarEclipse(start);
  globals={solar:Math.abs(solar.peak.date.getTime()-day)<3*D?solar:null,lunar:lunar.sd_partial>0&&Math.abs(lunar.peak.date.getTime()-day)<3*D?lunar:null};
  if(globalEclipseCache.size>64)globalEclipseCache.clear();globalEclipseCache.set(utc,globals)
 }
 const out={},obs=new Astro.Observer(loc.lat,loc.lon,0);
 if(globals.solar){
  const peak=globals.solar.peak.date.getTime(),ev=Astro.SearchLocalSolarEclipse(new Date(peak-2*D),obs);
  if(Math.abs(ev.peak.time.date.getTime()-peak)<12*3600000)out.solar={type:ev.kind,start:ev.partial_begin.time.date.getTime(),end:ev.partial_end.time.date.getTime(),peak:ev.peak.time.date.getTime(),totalStart:ev.total_begin?.time.date.getTime(),totalEnd:ev.total_end?.time.date.getTime()}
 }
 if(globals.lunar){const ev=globals.lunar,peak=ev.peak.date.getTime();out.lunar={type:ev.kind,start:peak-ev.sd_partial*M,end:peak+ev.sd_partial*M,peak,totalStart:ev.sd_total>0?peak-ev.sd_total*M:null,totalEnd:ev.sd_total>0?peak+ev.sd_total*M:null}}
 for(const [kind,ev] of Object.entries(out)){
  const body=kind==='solar'?Astro.Body.Sun:Astro.Body.Moon;
  const set=Astro.SearchRiseSet(body,obs,-1,new Date(ev.start),Math.max(.001,(ev.end-ev.start)/D));
  ev.visibleEnd=set?.date.getTime()??ev.end
 }
 if(eclipseCache.size>128)eclipseCache.clear();eclipseCache.set(key,out);return out
}
function celestialState(st){
 if(typeof Astro==='undefined')return null;
 const t=st.t,loc=st.loc,date=new Date(t),obs=new Astro.Observer(loc.lat,loc.lon,0);
 const moon=apparent(Astro.Body.Moon,obs,t),sun=apparent(Astro.Body.Sun,obs,t),illum=Astro.Illumination(Astro.Body.Moon,date);
 const rm=Math.asin(1738.1/(moon.dist*Astro.KM_PER_AU)),rs=Math.asin(695700/(sun.dist*Astro.KM_PER_AU));
 const sep=separation(sun,moon),result={moon,sun,illum:illum.phase_fraction,phase:Astro.MoonPhase(date),rm,rs,solar:null,lunar:null};
 // Check the exact contact events only near conjunction/opposition, avoiding a search on every animation frame.
 const sunOverlap=overlapArea(rs,rm,sep);
 if(sun.alt>-rs&&sunOverlap>0){
  const ev=eclipseEvents(t,loc).solar;
  if(ev&&t>=ev.start&&t<=ev.end)result.solar={...ev,obscuration:sunOverlap,activeKind:ev.totalStart!=null&&t>=ev.totalStart&&t<=ev.totalEnd?ev.type:'partial',radius:rm/rs,dist:sep/rs}
 }
 // Geocentric umbral geometry using the same shadow-cone method as Astronomy Engine.
 if(moon.alt>-rm&&result.illum>.97){
  const gv=Astro.GeoVector(Astro.Body.Sun,date,true),gm=Astro.GeoMoon(date),axis=[-gv.x,-gv.y,-gv.z],mv=[gm.x,gm.y,gm.z],u=dot3(axis,mv)/dot3(axis,axis);
  const target=axis.map((v,i)=>u*v-mv[i]),dist=length3(target)*Astro.KM_PER_AU;
  const umbra=695700-(1+u)*(695700-6459),obscuration=overlapArea(1738.1,Math.max(1,umbra),dist);
  if(u>0&&obscuration>0){
   const ev=eclipseEvents(t,loc).lunar;
   if(ev&&t>=ev.start&&t<=ev.end){
    const anti=Astro.Horizon(date,obs,(sun.ra+12)%24,-sun.dec,'normal');
    result.lunar={...ev,obscuration,activeKind:ev.totalStart!=null&&t>=ev.totalStart&&t<=ev.totalEnd?'total':'partial',radius:umbra/1738.1,dist:dist/1738.1,shadow:{az:anti.azimuth*RAD,alt:anti.altitude*RAD}}
   }
  }
 }
 return result
}
