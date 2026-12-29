// Kitaban Lights Lab 0.1: pure light policy; all religious times come from Kitaban.
const KL = (() => {
  const MIN=60000, HOUR=60*MIN, DAY=24*HOUR, VERSION='kitaban-23.2.2-lab.1';
  // Exact original dark-theme bar colours, independent of the display theme.
  const PALETTE=['#9ddbf7','#ffdb53','#ffa04e','#db9ef6','#92aaff','#b1d8e4','#f08080'];
  const NAMES=['Fajr','Dhuhr','Asr','Maghrib','Isha','Night Prayer'];
  const round=t=>Number.isFinite(t)?Math.ceil(t):null;
  const interval=(r)=>Array.isArray(r)&&Number.isFinite(r[0])&&Number.isFinite(r[1])&&r[0]<r[1];
  function row(day,a){
    return [day,round(a.s.set),round(a.s.mg),round(a.mid),round(a.n.f),round(a.s.fo),
      round(a.s.fo+a.s.wait*MIN),a.rows.map(r=>[round(r[1]),round(r[2])])];
  }
  function validate(plan,now=Date.now()){
    if(!plan||plan.version!==VERSION||!Number.isSafeInteger(plan.generatedAt)||plan.generatedAt>now+10*MIN||
      !/^[a-zA-Z0-9]{1,32}$/.test(plan.fiqh)||plan.zone!=='Asia/Kuwait'||
      !Array.isArray(plan.enabled)||plan.enabled.length!==6||plan.enabled.some(x=>typeof x!=='boolean')||
      !Array.isArray(plan.rows)||plan.rows.length<2||plan.rows.length>405)throw Error('Invalid plan');
    const date=/^\d{4}-\d{2}-\d{2}$/;
    const validTime=(v,base)=>v===null||(Number.isSafeInteger(v)&&v>=base-DAY&&v<base+2*DAY);
    let prior=null;
    for(const r of plan.rows){
      if(!Array.isArray(r)||r.length!==8||!date.test(r[0]))throw Error('Invalid day');
      const base=Date.parse(r[0]+'T00:00:00+03:00');
      if(!Number.isFinite(base)||(prior!==null&&base-prior!==DAY))throw Error('Missing or unordered day');
      if(r.slice(1,7).some(v=>!validTime(v,base))||!Array.isArray(r[7])||r[7].length!==6||
        r[7].some(x=>!Array.isArray(x)||x.length!==2||x.some(v=>!validTime(v,base))))throw Error('Invalid timestamp');
      prior=base;
    }
    const first=Date.parse(plan.rows[0][0]+'T00:00:00+03:00'),last=Date.parse(plan.rows.at(-1)[0]+'T00:00:00+03:00')+DAY;
    if(now<first||now>=last||last-now<DAY)throw Error('Plan does not cover today and tomorrow');
    return plan;
  }
  function windows(r,enabled){
    const [date,set,mg,mid,dawn,fo,fv,rows]=r,w=[];
    function add(start,end,name,kind,colors,priority){
      if(Number.isFinite(start)&&Number.isFinite(end)&&start<end)
        w.push({start,end,name,kind,colors,priority});
    }
    for(let i=0;i<6;i++){
      if(!enabled[i]||!interval(rows[i]))continue;
      let [s,e]=rows[i];
      // Preserve approved 30-second safeguards independently of overlapping rulings.
      if(i===3)e-=30000;
      if(i===4)s+=30000;
      add(s,e,NAMES[i],'solid',[i],[10,11,12,13,14,15][i]);
    }
    // The transparent stripe is represented by a gradual fade towards darkness.
    if(enabled[0]&&Number.isFinite(fo)&&Number.isFinite(fv))
      add(fo,Math.min(fv,rows[0][1]??fv),'Fajr precaution','breath',[0,-1],30);
    add(set,mg,'Sunset to Maghrib','breath',[6,3],40);
    // The 3-colour stripe is a warning after legal midnight; when Night Fathilah
    // is active, cycle 15min stripe + 45min steady, anchored to its actual start.
    // Before Night Fathilah, no steady virtue indication is allowed.
    if(Number.isFinite(mid)&&Number.isFinite(dawn)&&mid<dawn){
      const ns=interval(rows[5])?rows[5][0]:null;
      const begin=Number.isFinite(ns)?Math.max(mid,ns):dawn;
      for(let t=mid;t<Math.min(begin,dawn);t+=HOUR)
        add(t,Math.min(t+15*MIN,begin,dawn),'Midnight precaution','breath',[3,4,5],50);
      if(enabled[5]&&Number.isFinite(ns)){
        const end=Math.min(dawn,rows[5][1]);
        for(let t=ns;t<end;t+=HOUR)
          add(Math.max(mid,t),Math.min(t+15*MIN,end),'Night prayer breathing','breath',[3,4,5],50);
      }else if(!enabled[5]){
        for(let t=begin;t<dawn;t+=HOUR)
          add(t,Math.min(t+15*MIN,dawn),'Midnight precaution','breath',[3,4,5],50);
      }
    }
    return w;
  }
  function around(plan,now){
    if(!plan)return [];
    return plan.rows.filter(r=>{let d=Date.parse(r[0]+'T00:00:00+03:00');return d>=now-2*DAY&&d<=now+2*DAY;})
      .flatMap(r=>windows(r,plan.enabled));
  }
  function active(ws,now){
    return ws.filter(w=>w.start<=now&&now<w.end).sort((a,b)=>b.priority-a.priority||b.start-a.start)[0]||null;
  }
  const signature=w=>w?JSON.stringify([w.kind,w.colors,w.name]):'off';
  function next(ws,now){
    return [...new Set(ws.flatMap(w=>[w.start,w.end]))].filter(t=>t>now)
      .sort((a,b)=>a-b).find(t=>signature(active(ws,t-1))!==signature(active(ws,t)))||null;
  }
  function hsv(hex){
    const [r,g,b]=hex.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255);
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    let h=d===0?0:max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;
    return {h:Math.round(h*60),s:Math.round(max===0?0:d/max*1000),v:1000};
  }
  function color(id){return hsv(PALETTE[id]);}
  function scene(ids){
    const first=color(ids.find(i=>i>=0));
    return {scene_num:8,scene_units:ids.map(i=>({
      bright:0,...(i===-1?{...first,v:0}:color(i)),temperature:0,unit_change_mode:'gradient',
      unit_gradient_duration:83,unit_switch_duration:83
    }))};
  }
  return {MIN,HOUR,DAY,VERSION,PALETTE,NAMES,row,validate,windows,around,active,next,signature,color,scene};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KL;
