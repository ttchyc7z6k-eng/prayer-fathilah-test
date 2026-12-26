// Uses the same bundled Astronomy Engine as the crescent screen.
const {eclipseGeometry,visibleSegment}=require('../App/eclipse-geometry.js');
const MIN=60000;
function eclipseEvents(p,now){return p.eclipse?eclipseGeometry(p,now).map(e=>message(e,p)):[]}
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
 let body=ar?'تنبيه لصلاة الآيات\nيبدأ '+name+' المحلي بعد ١٥ دقيقة، الساعة '+time(e.start)+'.\nالمدة حتى الانجلاء: '+dur+'، والانجلاء الساعة '+endTime+'.':'Ayat prayer reminder\n'+name+' begins locally in 15 minutes, at '+time(e.start)+'.\nDuration until eclipse ends: '+dur+'; ends at '+endTime+'.';
 if(visibleEnd)body+=ar?'\nتنتهي إمكانية الرصد محلياً عند غروب القرص الساعة '+time(e.visibleEnd)+'.':'\nLocal visibility ends when the disc sets at '+time(e.visibleEnd)+'.';
 if(solar)body+=ar?'\nلا تنظر إلى الشمس مباشرة دون حماية خاصة بالكسوف.':'\nDo not look directly at the Sun without eclipse-rated eye protection.';
 return {id:'eclipse:'+e.kind+':'+Math.round((e.globalPeak??e.peak)/MIN),at:e.start-15*MIN,title:ar?(solar?'كسوف الشمس':'خسوف القمر'):name,body,view:'home',start:e.start,end:e.end,visibleEnd:e.visibleEnd};
}
module.exports={eclipseEvents,message,visibleSegment,duration};
