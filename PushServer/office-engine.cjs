// Explicit Najaf office announcements as published by the affiliated research centre.
// Never interpret a visibility forecast, annual calendar, or social media post as a declaration.
'use strict';
const SITE='https://arabic.nojumi.org';
const LIST=SITE+'/WebPages/Crescent.aspx';
const DAY=86400000;
const normal=s=>String(s||'').normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&#39;|&apos;/gi,"'").replace(/&quot;/gi,'"').replace(/\s+/g,' ').trim();
const plain=s=>normal(String(s||'').replace(/<[^>]*>/g,' '));
const aliases=[
 [1,'محرم','Muharram',['محرم','المحرم','محرم الحرام','المحرم الحرام']],
 [2,'صفر','Safar',['صفر','صفر المظفر']],
 [3,'ربيع الأول','Rabi al-Awwal',['ربيع الاول']],
 [4,'ربيع الآخر','Rabi al-Thani',['ربيع الاخر','ربيع الثاني']],
 [5,'جمادى الأولى','Jumada al-Ula',['جمادي الاولي','جمادي الاول']],
 [6,'جمادى الآخرة','Jumada al-Akhirah',['جمادي الاخرة','جمادي الثانية']],
 [7,'رجب','Rajab',['رجب','رجب الاصب','رجب المرجب']],
 [8,'شعبان','Shaban',['شعبان','شعبان المعظم']],
 [9,'رمضان','Ramadan',['رمضان','رمضان المبارك','رمضان الكريم']],
 [10,'شوال','Shawwal',['شوال','شوال المكرم']],
 [11,'ذي القعدة','Dhu al-Qidah',['ذي القعدة','ذو القعدة']],
 [12,'ذي الحجة','Dhu al-Hijjah',['ذي الحجة','ذو الحجة','ذي الحجة الحرام','ذو الحجة الحرام']]
];
const dayKey=(t)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
const dayMS=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?Date.parse(s+'T00:00:00Z'):NaN;
const officeTitle=s=>/مكتب\s+(?:سماحة\s+)?السيد\s+السيستاني/.test(s)&&/الاول\s+من\s+شهر/.test(s)&&!/(?:توقع|احتمال|امكانية)/.test(s);
function allowed(u,article=false){
 try{const x=new URL(u,SITE);if(x.origin!==SITE||x.username||x.password||x.search||x.hash)return null;
  if(!article&&x.pathname==='/WebPages/Crescent.aspx')return LIST;
  const id=/^\/news\/(\d{1,8})(?:\/[^/?#]+)?\/?$/.exec(x.pathname);
  return id?SITE+'/news/'+id[1]:null;
 }catch{return null}
}
function candidateLinks(html){
 const result=[];
 for(const m of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  const url=allowed(m[1],true),title=plain(m[2]);
  if(url&&officeTitle(title)&&!result.includes(url))result.push(url);
 }
 return result.slice(0,3);
}
function parseArticle(html,url,now){
 const source=allowed(url,true);if(!source)return null;
 const title=plain(/<h1\b[^>]*class=["'][^"']*article-title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1]);
 if(!officeTitle(title))return null;
 const bodyStart=/<div\b[^>]*id=["']contentbody["'][^>]*>\s*<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(html);
 const body=plain(bodyStart?.[1]);
 if(!/^اعلن\s+مكتب\s+(?:سماحة\s+)?السيد\s+السيستاني(?=\s|\()/.test(body)||!body.includes('في النجف الاشرف')||/(?:توقع|احتمال|امكانية|لم يثبت)/.test(body))return null;
 let article=null;
 for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{const j=JSON.parse(m[1]);article=(j['@graph']||[j]).find(x=>x['@type']==='NewsArticle')||article}catch{}
 }
 if(!article||!officeTitle(normal(article.headline))||normal(article.articleSection)!=='وضعية الهلال')return null;
 const description=normal(article.description).replace(/(?:\.\.\.|…)$/,'').trim();
 if(description.length<60||!(description.startsWith(body)||body.startsWith(description)))return null;
 const publisher=article.publisher?.url||article.author?.url;
 // Some publishing templates put the website URL on the author object rather than publisher.
 if(!publisher)return null;try{if(new URL(publisher).origin!==SITE)return null}catch{return null}
 if(article.mainEntityOfPage&&allowed(article.mainEntityOfPage,true)!==source)return null;
 const match=/(?:الموافق\s*)?\(\s*(\d{1,2})\s*[-/–]\s*(\d{1,2})\s*[-/–]\s*(\d{4})\s*م?\s*\)\s*(?:،\s*)?(?:هو\s*)?الاول\s+من\s+شهر\s+(.+?)\s+(?:لعام\s+)?(\d{4})\s*(?:ه\s*\.?|هـ|هجري|للهجرة)/.exec(body);
 if(!match)return null;
 const [_,d,m,y,name,hy]=match,firstDay=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'),at=dayMS(firstDay);
 if(!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==firstDay)return null;
 const yr=+hy,month=aliases.find(a=>a[3].includes(normal(name)));if(!month||yr<1400||yr>1600||!month[3].some(n=>title.includes(n))||!title.includes(String(yr)))return null;
 const today=dayMS(dayKey(now)),published=dayMS(String(article.datePublished||'').slice(0,10));
 // Reject stale/future or malformed source. Permits an announcement of tomorrow or the next day.
 if(at<today||at>today+2*DAY||!Number.isFinite(published)||published<today-2*DAY||published>today+2*DAY||Math.abs(at-published)>2*DAY)return null;
 const fmt=new Intl.DateTimeFormat('en-u-ca-islamic-civil-nu-latn',{timeZone:'UTC',day:'numeric',month:'numeric',year:'numeric'});
 let consistent=false;for(let j=-2;j<=2;j++){
  const h=Object.fromEntries(fmt.formatToParts(new Date(at+j*DAY)).map(x=>[x.type,x.value]));
  if(+h.day===1&&+h.month===month[0]&&+h.year===yr)consistent=true;
 }
 if(!consistent)return null;
 return {source,year:yr,month:month[0],ar:month[1],en:month[2],firstDay,expires:at+DAY-3*3600000};
}
async function fetchHTML(url){
 let current=url;
 for(let i=0;i<4;i++){
  if(!allowed(current)||allowed(current)!==allowed(url))throw Error('Source outside allowlist');
  const r=await fetch(current,{redirect:'manual',headers:{'User-Agent':'Kitaban-Mawquta/21.1.33 (crescent announcement monitor)','Accept':'text/html'},signal:AbortSignal.timeout(15000)});
  if(r.status>=300&&r.status<400){const loc=r.headers.get('location');if(!loc)throw Error('Bad redirect');current=new URL(loc,current).href;continue}
  if(!r.ok)throw Error('Source response '+r.status);
  const len=Number(r.headers.get('content-length'));if(len>2000000)throw Error('Source too large');
  const html=await r.text();if(html.length>2000000)throw Error('Source too large');return html;
 }
 throw Error('Too many redirects');
}
async function checkOffice(now,fetcher=fetchHTML){
 const h=+new Intl.DateTimeFormat('en-u-ca-islamic-civil-nu-latn',{day:'numeric',timeZone:'Asia/Baghdad'}).format(now);
 if(!(h>=27||h<=2))return null; // Only near the month boundary.
 const html=await fetcher(LIST);
 for(const url of candidateLinks(html)){
  try {const a=parseArticle(await fetcher(url),url,now);if(a)return a;}catch{}
 }
 return null;
}
function officePayload(a,lang){
 const ar=lang!=='en',date=new Intl.DateTimeFormat(ar?'ar-KW-u-nu-arab-ca-gregory':'en-GB',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(a.firstDay+'T00:00:00Z'));
 return {id:'office:'+a.year+':'+a.month,title:ar?'إعلان مكتب السيد السيستاني':'Sistani office announcement',body:ar?'أعلن مكتب النجف الأشرف أن '+date+' هو أول شهر '+a.ar+' لعام '+String(a.year).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d])+' هـ. المصدر: مركز الدراسات والبحوث الفلكية.':'The Najaf office announced '+date+' as the first day of '+a.en+' '+a.year+' AH. Source: Centre for Astronomical Studies and Research.',view:'moon',source:a.source};
}
module.exports={candidateLinks,parseArticle,checkOffice,officePayload};
