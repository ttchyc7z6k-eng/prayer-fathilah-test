/* True 3D-coordinate orthographic renderer, dependency-free Canvas 2D rasterization.
   World space: east +x, north -y, vertical +z. The sky uses real solar altitude and azimuth. */
const bandCache=new Map();
function bands(st){
 const k=st.date+'|'+st.loc.lat+'|'+st.loc.lon+'|'+st.loc.zone+'|'+st.a.g.ar;
 if(bandCache.has(k))return bandCache.get(k);
 const arr=[];for(let h=0;h<24;h+=1/12){const t=localToUTC(st.date,h+1/24,st.loc.zone);arr.push({h,c:bandColor(t,st)})}
 if(bandCache.size>30)bandCache.clear();bandCache.set(k,arr);return arr
}
const smooth01=x=>{const v=clamp(x);return v*v*(3-2*v)};
function solarPose(st){
 const altitude=st.p.alt/RAD;
 // A fixed-radius celestial sphere: no artificial change in solar speed.
 // Its horizontal projection grows naturally as the Sun approaches the horizon.
 const distance=1.086,position=st.celestial?.sun||st.p;
 // Rendering uses the same topocentric ephemeris for both bodies. Keep the
 // established prayer schedule and apparent-rise visibility gate unchanged.
 return {visible:altitude>-.833,altitude,distance,az:position.az,rho:distance*Math.cos(position.alt),z:distance*Math.sin(position.alt),alpha:smooth01((altitude+.833)/1.25)};
}
function paintDial(ctx,W,H,st,view={},options={}){
 const pitch=clamp(view.pitch??24,7,65)*RAD,yaw=-(view.heading??0)*RAD,cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const R=Math.min(W*.43,H*.445),cx=W/2,cy=H*.515;
 const C=(x,y,z=0)=>{let rx=x*cs-y*sn,ry=x*sn+y*cs;return [cx+R*rx,cy+R*(ry*cp-z*sp)]};
 const V=(a,r,z=0)=>[Math.sin(a)*r,-Math.cos(a)*r,z],P=(a,r,z=0)=>C(...V(a,r,z));
 const poly=(pts,fill,stroke=null,lw=1)=>{if(!pts.length)return;ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}};
 const line=(pts,col,lw,dash=[])=>{ctx.save();ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineCap='round';ctx.setLineDash(dash);ctx.stroke();ctx.restore()};
 function arc(a,b,r,z=0,n=Math.max(3,Math.ceil(Math.abs(b-a)/.035))){return Array.from({length:n+1},(_,i)=>P(a+(b-a)*i/n,r,z))}
 function ring(a,b,lo,hi,fill,z=0){poly([...arc(a,b,hi,z),...arc(b,a,lo,z)],fill)}
 function ellipse(r,z,fill,stroke=null,lw=1){const [x,y]=C(0,0,z);ctx.beginPath();ctx.ellipse(x,y,R*r,R*r*cp,0,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
 function textAt(s,p,size,col,bold=true){ctx.font=(bold?'700 ':'500 ')+Math.round(size*R)+'px Arial, "DejaVu Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(s,p[0],p[1])}
 const screen=ctx,background=options.background,a0=hourAngle(0,st),direction=timeDirection(st);
 const staticKey=[W,H,pitch,yaw,st.date,st.loc.lat,st.loc.lon,st.loc.zone,st.a.g.ar].join('|');
 const cached=background&&background.width===W&&background.height===H&&background._dialKey===staticKey;
 const hG=clamp(.71/(Math.max(0,st.s.z)+2),.045,.355),r0=valid(st.s.z)&&st.s.z>=0?hG*st.s.z:0,compR=clamp(r0,.195,.615);
 if(!cached){
 if(background){background.width=W;background.height=H;ctx=background.getContext('2d')}
 const metal=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);for(const [i,c] of [[0,'#71512b'],[.13,'#d2ae6d'],[.23,'#ffe7ae'],[.37,'#8f6b32'],[.47,'#cda969'],[.65,'#e2c58c'],[.8,'#7f592b'],[1,'#daba75']])metal.addColorStop(i,c);
 ctx.clearRect(0,0,W,H);
 ctx.save();ctx.shadowColor='#000a';ctx.shadowBlur=R*.085;ctx.shadowOffsetY=R*.05;ellipse(1,-.045,'#342616');ctx.restore();
 const bezelSide=ctx.createLinearGradient(cx-R,cy,cx+R,cy);
 for(const [i,c] of [[0,'#61431e'],[.14,'#c39856'],[.30,'#a47b3e'],[.48,'#684619'],[.68,'#b68c4c'],[.84,'#e2bd79'],[1,'#765226']])bezelSide.addColorStop(i,c);
 for(let z=-.079;z<-.004;z+=.0045)ellipse(1,z,bezelSide,z<-.065?'#6d4a22':null,R*.001);
 ellipse(.999,-.009,null,'#e6b971',R*.004);
 ellipse(1,0,metal,'#e5c889',R*.003);
 for(let r=.968;r<1;r+=.0018)ellipse(r,.001,null,r%0.006<.003?'#fff0b24d':'#69471e66',R*.0008);
 ellipse(.998,.002,null,'#f7da9d',R*.0025);
 ellipse(.968,.003,null,'#ffdf9a99',R*.0023);
 ellipse(.964,.003,'#0a1911','#392f20',R*.0035);
 ellipse(.951,.004,'#0c2116','#cbb07a',R*.006);
 const field=ctx.createRadialGradient(cx-R*.2,cy-R*.27,0,cx,cy,R);field.addColorStop(0,'#294b39');field.addColorStop(.48,'#1b3b2d');field.addColorStop(.82,'#143023');field.addColorStop(1,'#0d2117');ellipse(.938,.005,field);
 for(let r=.014;r<.938;r+=.0045)ellipse(r,.005,null,Math.sin(r*963)>.1?'#b7c5a212':'#06150d22',R*.0007);
 const sheen=ctx.createLinearGradient(cx-R*.72,cy-R*.8,cx+R*.9,cy+R*.8);sheen.addColorStop(0,'#c9cda009');sheen.addColorStop(.29,'#d4e3bf13');sheen.addColorStop(.52,'#b9d3b200');sheen.addColorStop(1,'#00000025');ellipse(.937,.006,sheen);
 // Even 24-hour increments, coloured astronomical bands, special ticks.
 const bs=bands(st);let run=0;for(let i=1;i<=bs.length;i++){if(i===bs.length||bs[i].c!==bs[run].c){ring(a0+direction*bs[run].h*TAU/24,a0+direction*((bs[i-1].h+1/12)*TAU/24+.003),.827,.932,bs[run].c,.007);run=i}}
 ellipse(.827,.008,null,'#e2c78a',R*.003);ellipse(.932,.008,null,'#f2d497',R*.003);
 for(let i=0;i<48;i++){const a=a0+direction*i*TAU/48,hour=i%2===0;line([P(a,hour?.83:.887,.012),P(a,.93,.012)],hour?'#f3dfb3dd':'#f3dfb380',R*(hour?.0032:.0017))}
 const special=[st.prev,st.a,st.n].flatMap(q=>[[q.s.f,'#bfe4ec',.004],[q.s.rise,'#fff0cc',.005],[q.s.set,'#ffe2a7',.005],[q.s.mg,'#c7a5e5',.004],[q.third,'#fff4d5',.006],[q.last,'#fff4d5',.006],[q.mid,'#ff9b3d',.013]]);
 const used=new Set();for(const [t,c,lw] of special){if(!valid(t)||localDate(t,st.loc.zone)!==st.date)continue;const a=angleAt(t,st),key=Math.round(a*1000)+'|'+c;if(used.has(key))continue;used.add(key);line([P(a,.829,.013),P(a,.932,.013)],c,R*lw)}
 if(compR>0){const gr=ctx.createRadialGradient(cx-R*.12,cy-R*.12,0,cx,cy,R*compR);gr.addColorStop(0,'#75754c');gr.addColorStop(1,'#49563e');ellipse(compR,.009,gr,'#b1a77c77',R*.003)}
 for(const k of [0,2,4,6,7,14]){
  const rad=r0+hG*k/7;if(rad<.003||rad>.805)continue;
  ellipse(rad,.01,null,'#091911',R*.006);
  ellipse(rad,.01,null,'#a5a89088',R*.002)
 }
 if(background)background._dialKey=staticKey;
 }
 if(background){ctx=screen;ctx.clearRect(0,0,W,H);ctx.drawImage(background,0,0)}
 const activeRing=st.sunAbove&&st.t>=st.s.transit&&st.frac!==null?[0,2,4,6,7,14].filter(x=>x<=st.frac).pop():null;
 if(activeRing!==null){const rad=r0+hG*activeRing/7;if(rad>=.003&&rad<=.805){ctx.save();ctx.shadowColor='#92f1d3';ctx.shadowBlur=R*.025;ellipse(rad,.011,null,'#91efd2',R*.006);ctx.restore()}}
 // Physically computed ground shadow, clipped by the plate itself.
 if(st.shadowExists&&st.celestial?.solar?.activeKind!=='total'){
  const a=st.guide.shadowAz,L=hG*st.p.shadow,tip=Math.min(.923,L),w=.025;
  ctx.save();const [x,y]=C(0,0,.014);ctx.beginPath();ctx.ellipse(x,y,R*.935,R*.935*cp,0,0,TAU);ctx.clip();
  poly([P(a-Math.PI/2,w,.014),P(a,tip,.014),P(a+Math.PI/2,w,.014)],st.alignment==='shadow'?'#47ece7dd':'#030e0bc9');
  if(st.alignment==='shadow'){ctx.shadowColor='#68fff1';ctx.shadowBlur=R*.018;line([C(0,0,.015),P(a,tip,.015)],'#a0fff4',R*.009)}
  ctx.restore();
 }
 const metal=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);for(const [i,c] of [[0,'#71512b'],[.13,'#d2ae6d'],[.23,'#ffe7ae'],[.37,'#8f6b32'],[.47,'#cda969'],[.65,'#e2c58c'],[.8,'#7f592b'],[1,'#daba75']])metal.addColorStop(i,c);
 // Geographic Qibla guide independent of time orientation and camera tilt.
 const q=st.q,kr=Math.max(.06,compR*.77);
 if(options.qibla&&valid(q)){
  let gd=st.guide,guideR=Math.min(.78,Math.max(compR*1.4,.38)),opp=gd.reverse;
  const qCol='#8eece8',start=P(q+Math.PI,guideR,.018),end=P(q,Math.min(.78,Math.max(kr+.03,guideR)),.018);
  line([start,end],qCol,R*.0048,[R*.018,R*.012]);
  let ar=.025;const tailR=Math.min(.78,Math.max(kr+.03,guideR));poly([P(q,tailR,.019),P(q-.045,tailR-ar*1.5,.019),P(q+.045,tailR-ar*1.5,.019)],qCol);
  if(gd.defined&&gd.angle>.08){
   const rr=Math.min(.57,Math.max(.18,compR*.97)),e=gd.shadowAz+gd.delta,points=arc(gd.shadowAz,e,rr,.021,Math.max(4,Math.ceil(gd.angle/3)));
   line(points,qCol,R*.004);const ep=points[points.length-1],pre=points[points.length-2],dx=ep[0]-pre[0],dy=ep[1]-pre[1],n=Math.hypot(dx,dy)||1,vx=dx/n,vy=dy/n,sz=R*.022;
   poly([ep,[ep[0]-vx*sz-vy*sz*.48,ep[1]-vy*sz+vx*sz*.48],[ep[0]-vx*sz+vy*sz*.48,ep[1]-vy*sz-vx*sz*.48]],qCol);
   textAt(gd.angle.toFixed(1).replace(/\.0$/,'')+'°',P(gd.shadowAz+gd.delta/2,rr+.049,.022),.043,qCol)
  }
 }
 // Compass stays geographically fixed; hour tick angles remain fixed.
 for(const [n,a] of [['N',0],['E',Math.PI/2],['S',Math.PI],['W',Math.PI*1.5]])textAt(n,P(a,Math.max(.14,compR*.78),.025),Math.min(.057,compR*.20),'#f5e2ae');

 function box3D(a,r,size,height,z=0,cyan=false){
  const [x,y]=V(a,r),h=size/2,phi=.45;const corners=[[-h,-h],[h,-h],[h,h],[-h,h]].map(([u,v])=>[x+u*Math.cos(phi)-v*Math.sin(phi),y+u*Math.sin(phi)+v*Math.cos(phi)]),b=corners.map(p=>C(...p,z)),t=corners.map(p=>C(...p,z+height));
  let faces=Array.from({length:4},(_,i)=>({i,j:(i+1)%4,depth:(b[i][1]+b[(i+1)%4][1])/2})).sort((a,b)=>a.depth-b.depth);
  const cs=cyan?['#237c88','#399b9f','#7fe6e6','#2c9595']:['#24211b','#090b0a','#2a251c','#111310'];
  if(!cyan){ctx.save();ctx.shadowColor='#000b';ctx.shadowBlur=R*.016;poly(b,'#0007');ctx.restore()}
  for(const {i,j} of faces){poly([b[i],b[j],t[j],t[i]],cs[i],'#cfae6577',R*.0015);const bot=corners.map(p=>C(...p,z+height*.62)),top=corners.map(p=>C(...p,z+height*.77));poly([bot[i],bot[j],top[j],top[i]],cyan?'#baf9fd':'#b9974c');if(!cyan){for(let k=1;k<5;k++){let f=k/5,u=[bot[i][0]+(bot[j][0]-bot[i][0])*f,bot[i][1]+(bot[j][1]-bot[i][1])*f],v=[top[i][0]+(top[j][0]-top[i][0])*f,top[i][1]+(top[j][1]-top[i][1])*f];line([u,v],'#f1d28c77',R*.0015)}}}
  if(!cyan){
   const {i,j}=faces[faces.length-1];const face=(u,v)=>C(corners[i][0]*(1-u)+corners[j][0]*u,corners[i][1]*(1-u)+corners[j][1]*u,z+height*v);
   for(let k=1;k<18;k++){const u=k/18;line([face(u,.06),face(u,.60)],k%2?'#9b886114':'#0007',R*.0008)}
   poly([face(.59,.08),face(.84,.08),face(.84,.60),face(.59,.60)],'#a98b48','#e7c878',R*.0018);
   poly([face(.63,.13),face(.80,.13),face(.80,.55),face(.63,.55)],'#776033','#d3b66e',R*.001);line([face(.715,.13),face(.715,.55)],'#edcd83',R*.0012);
  }
  const roof=ctx.createLinearGradient(t[0][0],t[0][1],t[2][0],t[2][1]);roof.addColorStop(0,cyan?'#b8ffff':'#3e3a30');roof.addColorStop(1,cyan?'#65cdd4':'#171a16');poly(t,roof,cyan?'#94ffff':'#78633d',R*.0014);
 }
 box3D(q,kr,Math.min(.083,compR*.27),Math.min(.077,compR*.23),.017,st.alignment==='sun');
 // Metal cylindrical shakhis. Its geometry and the shadow use the same height.
 ctx.save();ctx.shadowColor='#000b';ctx.shadowBlur=R*.012;ellipse(.041,.019,'#0a140e');ctx.restore();
 ellipse(.038,.020,metal,'#f3cb80',R*.0026);ellipse(.031,.026,metal,'#9f7131',R*.0016);
 const stem=.018;const bottom=arc(0,TAU,stem,.024,44),top=arc(0,TAU,stem,hG+.024,44);
 const sides=[];for(let i=0;i<44;i++)sides.push({i,y:(bottom[i][1]+bottom[i+1][1])/2});
 for(const {i} of sides.sort((a,b)=>a.y-b.y)){const shade=Math.pow(.5+.5*Math.cos(i*TAU/44-.8),2.8),v=Math.round(72+182*shade);poly([bottom[i],bottom[i+1],top[i+1],top[i]],'rgb('+v+','+Math.round(v*.76)+','+Math.round(v*.39)+')')}
 const [gx,gy]=C(0,0,hG+.024),cap=ctx.createRadialGradient(gx-R*.006,gy-R*.006,0,gx,gy,R*stem);cap.addColorStop(0,'#fffce0');cap.addColorStop(.38,'#ffdf91');cap.addColorStop(1,'#9a6a2c');poly(top,cap,'#f4c97a',R*.0017);
 // One independent, high-contrast time point on the coloured civil-hour ring.
 const timeA=angleAt(st.t,st),markerRadius=.881,dot=P(timeA,markerRadius,.023);
 const pose=solarPose(st),sky=pose.visible?P(pose.az,pose.rho,pose.z+.025):null;
 // Every hour remains legible; only its radial label position changes. The
 // tick and the time point remain fixed on their correct civil-time angles.
 const labels=[];
 for(let h=0;h<24;h++){
  const a=hourAngle(h,st),base=P(a,.776,.022),nearTime=smooth01(1-Math.abs(signed(a-timeA))/(Math.PI/12));
  const nearSun=sky?smooth01((.165-Math.hypot(base[0]-sky[0],base[1]-sky[1])/R)/.12)*pose.alpha:0;
  // A continuous signed displacement: never flip a numeral abruptly from
  // one side to the other while the solar globe passes across its radius.
  let sunShift=0;
  if(nearSun>0&&sky){
   const out=P(a,.8,.022),dx=out[0]-base[0],dy=out[1]-base[1];
   const projection=((sky[0]-base[0])*dx+(sky[1]-base[1])*dy)/((Math.hypot(dx,dy)||1)*R);
   const inward=smooth01((projection+.025)/.05);
   sunShift=nearSun*(-.031+.119*inward);
  }
  const shift=.088*nearTime+(1-nearTime)*sunShift;
  labels.push({h,a,r:.776-shift,p:P(a,.776-shift,.022)});
 }

 function sphere(x,y,r,warm=true,alpha=1,texture=true){
  ctx.save();ctx.globalAlpha=alpha;const gr=ctx.createRadialGradient(x-r*.30,y-r*.35,r*.07,x,y,r);const stops=warm?['#fffbd0','#fff0a1','#e3a33c','#92511d']:['#b0c6c9','#788f97','#34474e','#26323a'];stops.forEach((c,i)=>gr.addColorStop([0,.28,.74,1][i],c));if(warm){ctx.shadowColor='#fbb23f';ctx.shadowBlur=r*.6}
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle=warm?'#ffe2a0':'#92a7a155';ctx.lineWidth=R*.0018;ctx.stroke();
  if(warm&&texture&&r>R*.024){
   ctx.shadowBlur=0;ctx.save();ctx.beginPath();ctx.arc(x,y,r*.96,0,TAU);ctx.clip();
   // Deterministic photospheric mottling: no animation jitter and no image download.
   let seed=12753;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   for(let k=0;k<120;k++){const a=rand()*TAU,d=Math.sqrt(rand())*r*.97,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,rr=r*(.018+rand()*.085);ctx.beginPath();ctx.arc(px,py,rr,0,TAU);ctx.fillStyle=k%3?'#fff1a125':'#9a3e172c';ctx.fill()}
   ctx.restore();
   ctx.beginPath();ctx.arc(x,y,r*.98,0,TAU);ctx.strokeStyle='#fff2b5c4';ctx.lineWidth=R*.0024;ctx.stroke();
  }
  ctx.restore()
 }
 const celestial=st.celestial||null;
 // Compute the sky orientation using the SAME view transform as the whole dial.
 const skyPos=obj=>P(obj.az,1.086*Math.cos(obj.alt),1.086*Math.sin(obj.alt)+.025);
 function skyDirection(from,to){
  const a=skyPos(from),b=skyPos(to),dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);
  return n>1e-6?[dx/n,dy/n]:[1,0]
 }
 // The Moon has ONE display position and size, irrespective of eclipse
 // status. Near conjunction the exaggerated on-screen discs require an
 // enlarged angular separation; outside conjunction it smoothly reverts
 // to the natural celestial sphere, never jumping at C1/C4.
 function moonDisplay(c){
  if(!c)return null;
  const origin=skyPos(c.sun),raw=skyPos(c.moon),sr=R*.055,normalRadius=R*.050;
  const dx=raw[0]-origin[0],dy=raw[1]-origin[1],physical=Math.hypot(dx,dy);
  const sep=separation(c.sun,c.moon),contact=c.rs+c.rm,scale=sr/c.rs;
  const ratio=c.rm/c.rs,actualRadius=sr*ratio;
  const near=1-smooth01((sep-3*RAD)/(15*RAD));
  const radius=normalRadius+(actualRadius-normalRadius)*near;
  // Exact angular geometry within contact; a smooth, saturating transition
  // outside contact prevents a sudden magnification or false occultation.
  const width=.28*RAD;
  const compressed=sep<=contact?sep:contact+width*(-Math.expm1(-(sep-contact)/width));
  const projectedPerRad=sep>1e-12?physical/sep:0;
  const extra=Math.max(0,scale-projectedPerRad)*compressed;
  const fade=1-smooth01(Math.max(0,physical-projectedPerRad*contact-.025*R)/Math.max(extra*2.5,.15*R));
  let distance=physical+extra*fade*near;
  if(sep<=contact)distance=scale*sep;
  // Both discs are enlarged, so outside actual contact they must not overlap
  // just because the projection compresses their angular separation.
  if(sep>contact&&sep<3*RAD)distance=Math.max(distance,sr+radius);
  // Use the projected celestial direction, with a tangent-derived fallback
  // for a coincident projection. No eclipse-state-dependent position.
  let ux=physical>1e-9?dx/physical:1,uy=physical>1e-9?dy/physical:0;
  if(physical<=1e-9&&sep>1e-9){
   const a=c.sun.az,b=c.sun.alt,u=celestialVector(a,b),v=celestialVector(c.moon.az,c.moon.alt);
   const east=[Math.cos(a),Math.sin(a),0],up=[-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b)];
   const ex=dot3(v,east),ey=dot3(v,up),n=Math.hypot(ex,ey)||1;ux=ex/n;uy=-ey/n;
  }
  return {center:[origin[0]+ux*distance,origin[1]+uy*distance],radius,sep,distance,alpha:smooth01((c.moon.alt/RAD+.23)/1),visible:c.moon.alt>=-.004};
 }
 const moonPose=moonDisplay(celestial);
 function moonDisk(moon,lunar,illum,sun){
  if(moon.alt<-.004)return; // Keep the new Moon as a dark disc above the horizon.
  const [x,y]=moonPose.center,r=moonPose.radius,light=skyDirection(moon,sun);
  ctx.save();ctx.globalAlpha=moonPose.alpha;
  ctx.translate(x,y);ctx.rotate(Math.atan2(light[1],light[0]));
  const dark=illum<.006;
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle=dark?'#080d10':'#27332c';ctx.fill();
  if(dark){ctx.strokeStyle='#78827885';ctx.lineWidth=Math.max(.65,R*.003);ctx.stroke()}
  ctx.clip();
  // The illuminated part is the correct circular/elliptic terminator for the phase fraction.
  const edge=1-2*illum;ctx.beginPath();
  for(let i=0;i<=80;i++){const yy=-1+2*i/80,xx=Math.sqrt(Math.max(0,1-yy*yy));if(!i)ctx.moveTo(r*xx,r*yy);else ctx.lineTo(r*xx,r*yy)}
  for(let i=80;i>=0;i--){const yy=-1+2*i/80,xx=edge*Math.sqrt(Math.max(0,1-yy*yy));ctx.lineTo(r*xx,r*yy)}
  ctx.closePath();const gr=ctx.createRadialGradient(r*.24,-r*.30,r*.03,0,0,r);gr.addColorStop(0,'#fffbe4');gr.addColorStop(.66,'#d7d6c6');gr.addColorStop(1,'#929e98');ctx.fillStyle=gr;ctx.fill();ctx.clip();
  const craters=[[-.32,-.32,.27],[.30,-.15,.19],[.05,.30,.25],[.48,.34,.14],[-.43,.29,.13],[-.01,-.50,.13]];
  for(const [a,b,c] of craters){ctx.beginPath();ctx.arc(a*r,b*r,c*r,0,TAU);ctx.fillStyle='#596f7242';ctx.fill()}
  ctx.restore();
  if(lunar){
   const v=skyDirection(moon,lunar.shadow);
   ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.clip();
   ctx.beginPath();ctx.arc(x+v[0]*lunar.dist*r,y+v[1]*lunar.dist*r,r*lunar.radius,0,TAU);
   const g=ctx.createRadialGradient(x-r*.25,y-r*.32,0,x,y,r*1.2);g.addColorStop(0,lunar.activeKind==='total'?'#c26035':'#703e32');g.addColorStop(1,lunar.activeKind==='total'?'#522019':'#1c1a19');ctx.fillStyle=g;ctx.fill();ctx.restore();
  }
 }
 if(celestial&&options.moon!==false&&!celestial.solar)moonDisk(celestial.moon,celestial.lunar,celestial.illum,celestial.sun);
 // The natural solar globe is separate from the single civil-time point.
 // No false vertical tether or second ground-projection dot.
 if(pose.visible&&pose.alpha>0){
  ctx.save();
  const sr=R*.055;
  // The globe approaches the rim on the same continuous orbit and fades
  // gently at the apparent horizon. No sudden clipping or radial acceleration.
  const aligned=st.shadowExists&&!celestial?.solar?smooth01((1-Math.abs(signed(st.q-st.p.az))/RAD)/.35):0;
  if(celestial?.solar?.activeKind==='total'){
   const halo=ctx.createRadialGradient(sky[0],sky[1],sr*.97,sky[0],sky[1],sr*2.25);halo.addColorStop(0,'#fff6d9a0');halo.addColorStop(.14,'#fff3c970');halo.addColorStop(.45,'#f5d8a52b');halo.addColorStop(1,'#f5d8a500');
   ctx.save();ctx.globalAlpha=pose.alpha;ctx.beginPath();ctx.arc(...sky,sr*2.25,0,TAU);ctx.fillStyle=halo;ctx.fill();ctx.beginPath();ctx.arc(...sky,sr,0,TAU);ctx.fillStyle='#10171a';ctx.fill();ctx.restore();
  }else if(aligned<1)sphere(...sky,sr,true,pose.alpha*(1-aligned));
  if(celestial?.solar){
   const e=celestial.solar;
   // Keep the real angular radius ratio and separation at the enlarged Sun scale.
   // Do not clip the eclipsing Moon to the solar disc: its entire silhouette
   // must remain visible against the dial sky, including the non-overlapping side.
   const [mx,my]=moonPose.center,mr=moonPose.radius;
   ctx.save();ctx.globalAlpha=pose.alpha;
   if(e.activeKind==='total'){
    // Paint the solar corona before the opaque Moon, never a bright solar rim over it.
    ctx.strokeStyle='#ffe6b0';ctx.shadowColor='#ffb963';ctx.shadowBlur=R*.026;ctx.lineWidth=R*.003;ctx.beginPath();ctx.arc(...sky,sr*1.03,0,TAU);ctx.stroke();ctx.shadowBlur=0;
   }
   ctx.beginPath();ctx.arc(mx,my,mr,0,TAU);ctx.fillStyle='#080d10';ctx.fill();
   ctx.strokeStyle='#78827899';ctx.lineWidth=Math.max(.65,R*.003);ctx.stroke();ctx.restore();
  }
  if(aligned>0){ctx.globalAlpha=pose.alpha*aligned;box3D(pose.az,pose.rho,.097,.097,pose.z+.025-.0485,true)}
  ctx.restore();
 }
 // The enlarged display discs can overlap during an ordinary conjunction,
 // even without a real eclipse. Preserve the dark lunar disc outside the Sun
 // and trace its true screen position subtly over the overlap; never fake an eclipse.
 if(celestial&&options.moon!==false&&!celestial.solar&&celestial.illum<.006&&celestial.moon.alt>=0&&sky&&pose.alpha>0){
  const [mx,my]=moonPose.center,mr=moonPose.radius,sr=R*.055;
  if(Math.hypot(mx-sky[0],my-sky[1])<mr+sr){
   ctx.save();ctx.globalAlpha=smooth01((celestial.moon.alt/RAD+.23)/1);
   ctx.beginPath();ctx.arc(mx,my,mr,0,TAU);ctx.strokeStyle='#69736fb0';ctx.lineWidth=Math.max(.65,R*.003);ctx.setLineDash([R*.012,R*.009]);ctx.stroke();ctx.restore();
  }
 }
 // Always mark the exact civil hour, even when the true Sun is projected over
 // a different segment. A dark outline separates the marker from every band.
 ctx.save();ctx.beginPath();ctx.arc(...dot,R*.033,0,TAU);ctx.fillStyle='#0b1914';ctx.fill();ctx.restore();
 sphere(...dot,R*.026,false,1,false);
 if(pose.alpha>0)sphere(...dot,R*.026,true,pose.alpha,false);
 ctx.beginPath();ctx.arc(...dot,R*.029,0,TAU);ctx.strokeStyle='#a9c5cf';ctx.lineWidth=R*.0035;ctx.stroke();
 if(pose.alpha>0){ctx.save();ctx.globalAlpha=pose.alpha;ctx.strokeStyle='#fff1c8';ctx.stroke();ctx.restore()}
 for(const l of labels)textAt(l.h===0?'00':String(l.h),l.p,.056,'#f7e6bd');
 return {gnomonHeight:hG,zeroRadius:r0,compassRadius:compR,sunAltitude:pose.altitude,activeRing,marker:{angle:timeA,radius:markerRadius,center:dot},labels,solarPose:pose,solarCenter:sky,moonPose};
}
