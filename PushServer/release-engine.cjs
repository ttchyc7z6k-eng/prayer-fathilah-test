'use strict';
const DAY=86400000;
const BASE='https://ttchyc7z6k-eng.github.io/prayer-fathilah-test/official/';
function validateRelease(x,now){
 if(!x||!x.published||!/^\d+\.\d+\.\d+$/.test(x.version)||typeof x.publishedAt!=='string'||!Array.isArray(x.ar)||!Array.isArray(x.en))return null;
 const published=Date.parse(x.publishedAt);
 if(!Number.isFinite(published)||published>now||now-published>7*DAY)return null;
 const valid=a=>a.length>0&&a.length<=5&&a.every(v=>typeof v==='string'&&v.trim().length>0&&v.length<=120)&&a.join(' • ').length<=550;
 if(!valid(x.ar)||!valid(x.en))return null;
 return {version:x.version,published,ar:x.ar,en:x.en};
}
async function fetchRelease(now,fetcher=fetch){
 const opts={cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)};
 const r=await fetcher(BASE+'release-notes.json?check='+Math.floor(now/60000),opts);
 if(!r.ok)return null;
 const raw=await r.text();if(raw.length>8000)return null;
 const release=validateRelease(JSON.parse(raw),now);if(!release)return null;
 // Never send a release notification before the official worker identifies that release.
 const sw=await fetcher(BASE+'sw.js?check='+Math.floor(now/60000),opts);
 if(!sw.ok)return null;
 const version=/^const RELEASE='(\d+\.\d+\.\d+)'/.exec(await sw.text())?.[1];
 if(version!==release.version)return null;
 const index=await fetcher(BASE+'index.html?check='+Math.floor(now/60000),opts);
 if(!index.ok||!(await index.text()).includes('<footer dir="ltr">v'+release.version+'</footer>'))return null;
 return release;
}
function releasePayload(r,lang){
 const ar=lang==='ar';
 return {id:'release-'+r.version,title:ar?'تحديث كتابًا موقوتًا · v'+r.version:'Kitaban Mawquta update · v'+r.version,body:(ar?r.ar:r.en).join('\n• ').replace(/^/,'• '),view:'home'};
}
module.exports={validateRelease,fetchRelease,releasePayload};
