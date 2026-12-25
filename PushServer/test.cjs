const {test}=require('node:test'),assert=require('node:assert/strict');
const {createECDH,randomBytes}=require('node:crypto');
const fs=require('node:fs'),vm=require('node:vm');
const {makeService,validSubscription,validPrefs}=require('./server.cjs');
const {engine,eventList}=require('./prayer-engine.cjs');
const wp=require('web-push');
const prefs={lat:29.27,lon:48.02,zone:'Asia/Kuwait',lang:'ar',clock:'24',starts:['fajr','dhuhr','maghrib'],crescentForecast:false,eclipse:false,crescentWeather:true,hijriOffset:0};
const point=()=>{const p=createECDH('prime256v1');p.generateKeys();return p.getPublicKey().toString('base64url')};
const sub=()=>({endpoint:'https://fcm.googleapis.com/fcm/send/'+randomBytes(16).toString('hex'),keys:{p256dh:point(),auth:randomBytes(16).toString('base64url')}});
test('server calculation matches unchanged app source across locations, dates and all boundaries',()=>{
 const html=fs.readFileSync(require('node:path').join(__dirname,'../App/index.html'),'utf8');
 const source=html.slice(html.indexOf('function solar(date)'),html.indexOf('\n\nconst $=id'));
 const dates=['2026-12-22','2026-12-31','2027-01-01','2027-03-28','2027-06-21','2027-10-31'];
 for(const [lat,lon,zone] of [[29.27,48.02,'Asia/Kuwait'],[51.5,-.12,'Europe/London'],[33.9,151.2,'Australia/Sydney'],[40.7,-74,'America/New_York']]){
  const p={...prefs,lat,lon,zone},ctx={prefs:p,rad:Math.PI/180,M:60000,D:86400000};vm.createContext(ctx);vm.runInContext(source,ctx);
  for(const d of dates)assert.deepEqual(engine(p).schedule(d),JSON.parse(JSON.stringify(ctx.schedule(d))));
 }
 const t=engine(prefs).schedule('2026-12-22').rows[0][1],items=eventList(prefs,t).filter(e=>e.id.startsWith('2026-12-22'));
 assert.equal(items.length,3);assert.deepEqual(items.map(x=>x.id.split(':')[1]),prefs.starts);
 assert.equal(items[0].at,t);
 assert.deepEqual(items.map(e=>[e.title,e.at]),[['الفجر',t],['الظهرين',engine(prefs).schedule('2026-12-22').s.dh],['العشاءين',engine(prefs).schedule('2026-12-22').s.mg]]);

});
test('Web Push library produces encrypted payload and VAPID authentication',()=>{
 const keys=wp.generateVAPIDKeys(),s=sub();
 const details=wp.generateRequestDetails(s,'real encrypted test',{vapidDetails:{subject:'mailto:operator@example.com',...keys},TTL:90});
 assert.equal(details.headers['Content-Encoding'],'aes128gcm');assert.match(details.headers.Authorization,/vapid/);assert.ok(Buffer.isBuffer(details.body));assert.equal(details.body.includes('real encrypted test'),false);
});
test('subscription, permission boundary, scheduling, dedup, retry, test rate limit, removal',async()=>{
 const a=engine(prefs).schedule('2026-12-22').rows[0][1];let now=a-1000,sendCount=0,failNext=false,expired=false,pack=[];
 const s=makeService({dbPath:':memory:',origin:'https://example.com',publicKey:'fake-key',now:()=>now,log:()=>{},send:async(sub,payload,opts)=>{sendCount++;pack.push({sub,payload:JSON.parse(payload),opts});if(failNext){failNext=false;throw {statusCode:503}}if(expired)throw {statusCode:410}}});
 await new Promise(r=>s.server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+s.server.address().port,token='a'.repeat(64),t2='b'.repeat(64);
 const call=(path,method='GET',data,auth=token,origin='https://example.com')=>fetch(root+path,{method,headers:{Origin:origin,Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 try{
  assert.equal((await call('/v1/key')).status,200);assert.equal((await call('/v1/key','GET',undefined,token,'https://wrong.com')).status,403);
  const subscription=sub();assert.equal((await call('/v1/device','PUT',{subscription:{...subscription,endpoint:'https://127.0.0.1/'},prefs})).status,400);
  assert.equal((await call('/v1/device','PUT',{subscription,prefs})).status,200);
  assert.equal((await call('/v1/device','PUT',{subscription,prefs},t2)).status,409);
  await s.scheduleOnce();assert.equal(sendCount,0);
  now=a+1;await s.scheduleOnce();await s.scheduleOnce();assert.equal(sendCount,1);
  assert.equal(pack[0].payload.title,'الفجر');assert.equal(pack[0].payload.at,a);
  assert.equal((await call('/v1/test','POST')).status,200);assert.equal((await call('/v1/test','POST')).status,429);
  assert.equal(sendCount,2);
  now=engine(prefs).schedule('2026-12-22').rows[1][1]+1;failNext=true;await s.scheduleOnce();await s.scheduleOnce();await s.scheduleOnce();assert.equal(sendCount,4);
  assert.equal((await call('/v1/device','DELETE')).status,200);assert.equal(s.db.prepare('SELECT count(*) n FROM devices').get().n,0);
  assert.equal((await call('/v1/test','POST')).status,404);
  const subscription2=sub();assert.equal((await call('/v1/device','PUT',{subscription:subscription2,prefs:{...prefs,lang:'en'}},t2)).status,200);
  expired=true;assert.equal((await call('/v1/test','POST',undefined,t2)).status,502);assert.equal(s.db.prepare('SELECT count(*) n FROM devices').get().n,0);
 }finally{s.server.close();s.db.close()}
});

test('Crescent forecast: threshold 51 inclusive, correct next month, conditional wording and weather',async()=>{
 const {moonEngine,visibleScore,forecastPayload,forecastEvent,hijri}=require('./moon-engine.cjs');
 const h={m:8,d:29},p={...prefs,crescentForecast:true};
 assert.equal(forecastPayload('2027-02-06',h,50,p),null);
 for(const score of [51,75,100]){
  const e=forecastPayload('2027-02-06',h,score,p);assert.ok(e);assert.match(e.body,/رمضان/);assert.match(e.body,/وإذا ثبت/);assert.ok(e.body.includes(String(score).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d])+'٪'));
 }
 assert.equal(forecastPayload('2027-02-06',{m:8,d:2},75,p),null);
 assert.match(forecastPayload('2027-02-06',{m:12,d:30},51,p).body,/محرم/);
 const {astro,weatherScore}=moonEngine(p.zone),o=astro('2027-02-07',p.lat,p.lon,false);
 assert.ok(o&&Number.isFinite(o.astro));
 assert.equal(visibleScore({astro:75,width:.2},null,true,weatherScore),null);
 assert.equal(visibleScore({astro:51,width:.2},null,false,weatherScore),51);
 assert.equal(visibleScore({astro:75,width:.2},{cloud:0,visibility:10},true,weatherScore),75);
 assert.equal(visibleScore({astro:75,width:.2},{cloud:100,visibility:.1},true,weatherScore)<51,true);
 // Find one eligible real evening over the next year with clear mock weather.
 let found=false;
 for(let t=Date.parse('2027-01-01T09:00:00Z');t<Date.parse('2028-01-01');t+=86400000){
  const e=await forecastEvent(p,t,async()=>({cloud:0,visibility:10}));
  if(e){found=true;assert.ok(e.expires>t);assert.equal(e.view,'moon');assert.match(e.body,/وإذا ثبت/);break}
 }
 assert.ok(found,'eligible evening found');
});

test('Local eclipse timing and duration, including horizon visibility and geographic exclusion',()=>{
 const {eclipseEvents,duration}=require('./eclipse-engine.cjs'),t=Date.parse('2024-04-08T18:00:00Z');
 const dallas={...prefs,eclipse:true,lat:32.78,lon:-96.8,zone:'America/Chicago'};
 const solar=eclipseEvents(dallas,t).find(e=>e.title==='كسوف الشمس');
 assert.ok(solar);assert.equal(solar.start-solar.at,15*60000);assert.ok(solar.end>solar.start);assert.match(solar.body,/المدة حتى الانجلاء/);
 assert.match(solar.body,/لا تنظر إلى الشمس/);
 assert.equal(eclipseEvents({...prefs,eclipse:true},t).some(e=>e.title==='كسوف الشمس'),false);
 const lunar=eclipseEvents({...prefs,eclipse:true},Date.parse('2025-09-07T18:00:00Z')).find(e=>e.title==='خسوف القمر');
 assert.ok(lunar);assert.equal(lunar.start-lunar.at,15*60000);assert.match(lunar.body,/الانجلاء الساعة/);
 assert.equal(eclipseEvents({...prefs,eclipse:false},t).length,0);
 assert.equal(duration(155*60000,true),'ساعتان و٣٥ دقيقة');
});
test('Scheduler sends eclipse exactly once at its advance event and forecast once per evening',async()=>{
 const {eclipseEvents}=require('./eclipse-engine.cjs'),{forecastEvent}=require('./moon-engine.cjs');
 const eclipsePrefs={...prefs,starts:[],eclipse:true,lat:32.78,lon:-96.8,zone:'America/Chicago'};
 const event=eclipseEvents(eclipsePrefs,Date.parse('2024-04-08T18:00:00Z')).find(e=>e.title==='كسوف الشمس');
 let now=event.at-1000,pack=[];
 const s=makeService({dbPath:':memory:',origin:'https://example.com',publicKey:'mock',now:()=>now,log:()=>{},send:async(sub,payload)=>pack.push(JSON.parse(payload))});
 const register=async(p,token)=>{
  const res=await fetch('http://127.0.0.1:'+s.server.address().port+'/v1/device',{method:'PUT',headers:{Origin:'https://example.com',Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({subscription:sub(),prefs:p})});
  assert.equal(res.status,200);
 };
 try{
  await new Promise(r=>s.server.listen(0,'127.0.0.1',r));await register(eclipsePrefs,'c'.repeat(64));
  await s.scheduleOnce();assert.equal(pack.length,0);now=event.at+1;
  await s.scheduleOnce();await s.scheduleOnce();assert.equal(pack.length,1);assert.equal(pack[0].id,event.id);
  const p={...prefs,starts:[],crescentForecast:true,crescentWeather:false};
  let eligible;
  for(let t=Date.parse('2027-01-01T09:00:00Z');t<Date.parse('2028-01-01');t+=86400000){if(await forecastEvent(p,t)){eligible=t;break}}
  assert.ok(eligible);now=eligible-1000;await register(p,'d'.repeat(64));now=eligible;
  await s.scheduleForecasts();assert.equal(pack.length,2);assert.match(pack[1].id,/^forecast:/);now+=300001;
  await s.scheduleForecasts();assert.equal(pack.length,2);
 }finally{s.server.close();s.db.close()}
});

test('optional night prayer notification matches Islamic midnight without changing existing entry events',()=>{
 const t=Date.parse('2026-12-22T12:00:00Z'),p={...prefs,starts:['fajr','dhuhr','maghrib','night']};
 const a=engine(p).schedule('2026-12-22'),events=eventList(p,t).filter(e=>e.id.startsWith('2026-12-22'));
 const night=events.find(e=>e.id.endsWith(':night:start'));
 assert.ok(night);assert.equal(night.at,a.rows[5][1]);assert.match(night.body,/فضيلة صلاة الليل/);
 assert.equal(eventList(prefs,t).some(e=>e.id.includes(':night:')),false);
 assert.equal(validPrefs({...p,officeAnnouncement:true}).starts.length,4);
});

test('source parser accepts explicit first-day announcement only, rejects forecasts, stale dates, wrong publishers and contradictions',async()=>{
 const {candidateLinks,parseArticle,checkOffice,officePayload}=require('./office-engine.cjs');
 const url='https://arabic.nojumi.org/news/9999',now=Date.parse('2026-12-10T18:00:00Z');
 // Synthetic source fixture (not an actual publication or sent to a real user).
 const title='مكتب سماحة السيد السيستاني: يوم الجمعة هو الأول من شهر رجب 1448 للهجرة';
 const body='أعلن مكتب سماحة السيد السيستاني في النجف الأشرف أن يوم الجمعة الموافق (11-12-2026 م) هو الأول من شهر رجب لعام 1448 للهجرة.';
 const meta={'@type':'NewsArticle',headline:title,description:body,datePublished:'2026-12-10',articleSection:'وضعية الهلال',publisher:{url:'https://arabic.nojumi.org'}};
 const html=(b=body,m=meta,t=title)=>'<h1 class="article-title">'+t+'</h1><div id="contentbody"><p>'+b+'</p></div><script type="application/ld+json">'+JSON.stringify(m)+'</script>';
 const list='<a href="/news/9998">توقعات هلال شهر رجب</a><a href="/news/9999">'+title+'</a><a href="https://evil.example/news/123">'+title+'</a>';
 assert.deepEqual(candidateLinks(list),[url]);const a=parseArticle(html(),url,now);
 assert.ok(a);assert.equal(a.month,7);assert.equal(a.firstDay,'2026-12-11');assert.equal(officePayload(a,'ar').source,url);
 assert.match(officePayload(a,'ar').body,/النجف الأشرف/);assert.match(officePayload(a,'en').body,/Rajab/);
 assert.equal(parseArticle(html(),url,Date.parse('2026-12-25T12:00:00Z')),null);
 assert.equal(parseArticle(html(body.replace('أعلن','يتوقع'),meta),url,now),null);
 assert.equal(parseArticle(html(body,{...meta,publisher:{url:'https://bad.example'}}),url,now),null);
 assert.equal(parseArticle(html(body,meta,title.replace('رجب','شعبان')),url,now),null);
 assert.equal(parseArticle(html(), 'https://evil.example/news/9999',now),null);
 const truncated={...meta,description:body.slice(0,95)+'...'};
 assert.ok(parseArticle(html(body,truncated),url,now));
 assert.deepEqual(await checkOffice(now,async u=>u.endsWith('Crescent.aspx')?list:html()),a);
 assert.equal(await checkOffice(now,async u=>u.endsWith('Crescent.aspx')?list:html(body.replace('أعلن','يتوقع'))),null);
});
test('official-month announcement scheduler sends once to opting-in users only, even when forecast is disabled',async()=>{
 const date=Date.parse('2026-12-10T18:00:00Z');let now=date,pack=[];
 const a={source:'https://arabic.nojumi.org/news/9999',year:1448,month:7,ar:'رجب',en:'Rajab',firstDay:'2026-12-11',expires:date+DAY_FIX()};
 function DAY_FIX(){return 24*3600000}
 const s=makeService({dbPath:':memory:',origin:'https://example.com',publicKey:'mock',now:()=>now,officeProvider:async()=>a,send:async(sub,payload)=>pack.push(JSON.parse(payload))});
 try{
  await new Promise(r=>s.server.listen(0,'127.0.0.1',r));
  for(const [token,officeAnnouncement] of [['a'.repeat(64),true],['b'.repeat(64),false]]){
   const res=await fetch('http://127.0.0.1:'+s.server.address().port+'/v1/device',{method:'PUT',headers:{Origin:'https://example.com',Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({subscription:sub(),prefs:{...prefs,starts:[],officeAnnouncement}})});assert.equal(res.status,200);
  }
  await s.scheduleOffice();assert.equal(pack.length,1);assert.match(pack[0].id,/^office:/);now+=600001;await s.scheduleOffice();assert.equal(pack.length,1);
 }finally{s.server.close();s.db.close()}
});

test('preview deferred test is queued, dispatched without a client, and cancelled on unsubscribe', async()=>{
 let payloads=[],clock=Date.now();
 const s=makeService({dbPath:':memory:',origin:'https://example.com',publicKey:'fake-key',now:()=>clock,previewDelayMs:60,log:()=>{},send:async(_,body)=>payloads.push(JSON.parse(body))});
 await new Promise(r=>s.server.listen(0,'127.0.0.1',r));
 const root='http://127.0.0.1:'+s.server.address().port,token='c'.repeat(64);
 const call=(path,method,data)=>fetch(root+path,{method,headers:{Origin:'https://example.com',Authorization:'Bearer '+token,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 try{
  assert.equal((await call('/v1/device','PUT',{subscription:sub(),prefs})).status,200);
  let r=await call('/v1/test?delay=30','POST');assert.equal(r.status,202);assert.equal((await r.json()).queued,true);assert.equal(payloads.length,0);
  await new Promise(r=>setTimeout(r,110));assert.equal(payloads.length,1);assert.match(payloads[0].body,/30/);
  clock+=61000;assert.equal((await call('/v1/test?delay=30','POST')).status,202);assert.equal((await call('/v1/device','DELETE')).status,200);
  await new Promise(r=>setTimeout(r,110));assert.equal(payloads.length,1);
 }finally{s.server.close();s.db.close()}
});
