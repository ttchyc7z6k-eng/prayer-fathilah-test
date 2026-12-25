// Copied verbatim from v21.1.31 App/index.html. Parity tested; do not change independently.
function engine(prefs) {
 const rad=Math.PI/180,M=60000,D=86400000;
function solar(date){let [y,m,d]=date.split('-').map(Number),g=2*Math.PI*(Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/(Date.UTC(y+1,0,1)-Date.UTC(y,0,1)),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.001480*Math.sin(3*g),lat=prefs.lat*rad,noon=720-4*prefs.lon-eq,base=Date.parse(date+'T00:00:00Z'),off=e=>4*Math.acos(Math.max(-1,Math.min(1,(Math.sin(e)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)))))/rad,am=a=>base+(noon-off(-a*rad))*M,pm=a=>base+(noon+off(-a*rad))*M,shadow=x=>base+(noon+off(Math.atan(1/(Math.tan(Math.abs(lat-dec))+x))))*M;return {transit:base+noon*M,declination:dec,f:am(18),fo:am(18)+15*M,fe:am(6.1),rise:am(.833),set:pm(.833),dh:base+(Math.round(noon)+2)*M,de:shadow(4/7),as:shadow(2/7),ae:shadow(6/7),mg:pm(.833)+15*M,me:pm(15),is:pm(15)}}
function schedule(date){let s=solar(date),n=solar(new Date(Date.parse(date+'T00:00:00Z')+D).toISOString().slice(0,10)),night=n.f-s.set;return {s,n,rows:[['الفجر',s.fo,s.fe,'#9ddbf7'],['الظهر',s.dh,s.de,'#f3d36a'],['العصر',s.as,s.ae,'#f5a65b'],['المغرب',s.mg,s.me,'#c9a2e8'],['العشاء',s.is,s.set+night/3,'#a6b5ff'],['صلاة الليل',s.set+night/2,n.f,'#a6c8b6']]}}
 return {solar,schedule};
}
const events=['fajr','dhuhr','maghrib','night'];
const texts={
 ar:[['الفجر','حان الآن وقت صلاة الفجر.'],['الظهرين','حان الآن وقت صلاتي الظهر والعصر.'],['العشاءين','حان الآن وقت صلاتي المغرب والعشاء.'],['صلاة الليل','بدأ الآن وقت فضيلة صلاة الليل.']],
 en:[['Fajr','It is time for Fajr prayer.'],['Dhuhr & Asr','It is time for Dhuhr and Asr prayers.'],['Maghrib & Isha','It is time for Maghrib and Isha prayers.'],['Night prayer','The Fathilah time for Night prayer has begun.']]
};
function eventList(prefs, now) {
 const {schedule}=engine(prefs), {zone}=prefs;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
 const midnight=Date.parse(day+'T00:00:00Z'), result=[];
 for(let d=-1;d<=1;d++){
  const key=new Date(midnight+d*86400000).toISOString().slice(0,10),a=schedule(key);
  [a.s.fo,a.s.dh,a.s.mg,a.rows[5][1]].forEach((at,i)=>{
   const id=events[i];if(!prefs.starts.includes(id)||!Number.isFinite(at))return;
   const [title,body]=texts[prefs.lang==='en'?'en':'ar'][i];
   result.push({id:key+':'+id+':start',at,title,body,view:'home'});
  });
 }
 return result.sort((a,b)=>a.at-b.at);
}
module.exports={engine,eventList,events};
