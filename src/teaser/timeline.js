export const DURATIONS = [30,45,60];
export const CUTS = {
  30: [4,5,6,7,5,3],
  45: [6,8,10,10,7,4],
  60: [8,12,14,14,8,4],
};

export const clamp = (value, low = 0, high = 1) => Math.max(low,Math.min(value,high));
export const mix = (a,b,t) => a+(b-a)*t;
export const smooth = (value) => {
  const t=clamp(value);
  return t*t*(3-2*t);
};
export const angleMix = (a,b,t) => a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

export function segment(keys,time) {
  const upper=keys.findIndex(([at])=>at>time);
  if(upper<0) return [keys.at(-1),keys.at(-1),0];
  const b=keys[upper];
  const a=keys[Math.max(0,upper-1)];
  return [a,b,smooth((time-a[0])/(b[0]-a[0] || 1))];
}

const guard = 'Fight_Idle';
const step = 'Strafe_In_Place';
const punch = 'Punch';
const block = 'Block';
const hit = 'Hit_Reaction';
const down = 'Knockdown';

// Paths store [time, x, z, optional height]. A cue may start partway into its clip.
// Impacts store [time, height, hit-stop seconds, color]. All times are act-local.
const acts = [
  {
    name:'Arena Intro & Entrance', duration:8,
    paths:{
      sports:[[0,-5,-.85],[1.0,-4.9,-.85],[3.1,-3.48,-.26],[4.52,-2.6,.35],[6.6,-2,.58],[8,-1.8,.5]],
      aisha:[[0,5,-.46],[1.5,4.9,-.40],[3.9,3.7,.36],[5.4,2.8,1],[7.0,1.8,.56],[8,1.68,.5]],
    },
    cues:{
      sports:[[0,step,.74],[2.17,guard],[2.68,block,.68],[3.47,step],[5.78,guard]],
      aisha:[[0,'walk',.89],[3.52,'celebrate',1.23,1.1],[4.93,'idle'],[5.58,'walk'],[6.75,guard]],
    },
    shots:[
      [0,'wide',[-9,6.8,10.8]], [1.65,'wide',[-2,4.25,9.6]],
      [2.95,'hero',[1.47,1.0,3.12],'sports'], [4.35,'hero',[-1.58,1.16,3.03],'aisha'],
      [6.25,'wide',[.64,2.29,7.4]], [8,'side',[.18,1.64,5.5]],
    ],
    layers:{sports:[[2.12,3.46,'warmup']],aisha:[]},
  },
  {
    name:'Neutral Game & Spacing', duration:12,
    paths:{
      sports:[[0,-1.8,.5],[1.8,-1.65,1.65],[3.0,-.88,1.82],[4.17,-.4,1.0],[5.48,-.83,1.25],[6.5,-.71,.69],[8.0,-1.01,-.08],[9.5,-2.17,-.55],[12,-2.62,-.43]],
      aisha:[[0,1.68,.5],[1.65,.87,-.4],[3.0,.36,0],[4.17,.67,.99],[5.39,.38,1.08],[6.5,.47,.79],[8.0,.36,-.19],[9.5,-.42,-.39],[12,-.31,-.2]],
    },
    cues:{
      sports:[[0,guard],[.58,step,.89],[2.81,guard],[3.2,punch,1.34],[3.71,step,1.06],[4.1,punch,1.5],[4.75,guard],[5.04,block],[5.75,step],[6.25,guard],[6.87,punch,1.5],[7.42,block],[8.33,step,.92],[10.3,guard]],
      aisha:[[0,guard],[.73,'walk',1.08],[2.85,guard],[3.28,step,1.37],[4.12,block,1.3],[4.97,guard],[5.16,punch,1.53],[5.77,step],[6.26,block],[6.81,guard],[7.45,punch,1.25],[8.00,step],[9.4,'walk',.84],[10.68,guard]],
    },
    shots:[[0,'side',[.18,1.64,5.5]],[2.05,'orbit',[2.57,2.47,5.74]],[3.75,'shoulder',[-2.3,1.34,3.75]],[5.45,'impact',[1.72,.64,4.58]],[7.04,'side',[-.48,1.66,5.42]],[9.28,'shoulder',[2.25,1.52,4.73]],[12,'side',[.40,1.68,5.63]]],
    hits:[[4.36,1.31,.04,0x7adfff],[5.39,1.25,.05,0xffba69],[7.13,.52,.065,0xffd588],[7.75,1.25,.055,0x7ae7ff]],
    dust:[[2.75,'sports'],[7.12,'aisha'],[8.62,'sports']],
    layers:{sports:[[3.01,3.54,'feint'],[6.71,7.39,'lowKick']],aisha:[[3.12,3.85,'evade'],[5.05,5.67,'jab']]},
  },
  {
    name:'Momentum Shift · Sports Boy', duration:14,
    paths:{
      sports:[[0,-2.62,-.43],[1.25,-2.55,-.62],[2.0,-1.26,-.36],[3.14,-.63,-.08],[4.2,.10,.39],[5.43,.48,1.05,.62],[6.08,1.22,1.28],[7.24,.88,1.15],[8.7,.12,1.66],[10.29,-.82,1.36],[11.7,-1.27,.9],[14,-1.63,.93]],
      aisha:[[0,-.31,-.2],[1.26,-.28,-.13],[2.0,-.02,-.33],[3.14,.69,-.10],[4.2,1.31,.66],[5.45,1.8,1.27],[6.08,2.61,1.46],[7.32,3.54,1.34],[8.62,3.85,.45],[10.09,2.84,.10],[11.68,1.28,.55],[14,.65,.66]],
    },
    cues:{
      sports:[[0,guard],[1.09,step,2],[1.69,punch,1.31],[2.38,step,1.65],[2.83,punch,1.4],[3.66,step,1.6],[4.78,punch,.93],[5.98,block],[6.65,guard],[7.58,step],[9.12,guard],[10.24,step],[12.3,guard]],
      aisha:[[0,guard],[1.49,block,1.23],[2.20,step,1.29],[2.75,block,1.23],[3.32,hit],[4.01,'run',1.1],[4.86,block],[5.25,hit,1.06],[5.84,down],[7.03,'slide',1.24,.25],[8.08,'land',1.38,.58],[8.86,'jump',1.54,.19],[9.89,'walk',.93],[12.05,guard]],
    },
    shots:[[0,'side',[.40,1.68,5.63]],[1.36,'impact',[-1.96,.75,4.75]],[2.69,'shoulder',[2.72,1.56,4.25]],[4.45,'orbit',[.35,3.1,5.8]],[5.4,'impact',[-1.32,1.17,4.3]],[6.38,'side',[.06,1.67,6.13]],[8.1,'hero',[-1.30,1.15,3.5],'aisha'],[10.7,'orbit',[-2.68,2.8,6.34]],[14,'side',[-.38,1.55,5.55]]],
    hits:[[1.98,1.31,.058,0x7adfff],[3.13,1.28,.075,0xffbe6e],[5.39,1.57,.14,0xffac5d],[6.04,.28,.08,0xffcf93]],
    dust:[[1.18,'sports'],[4.74,'sports'],[6.08,'sports'],[6.44,'aisha'],[8.11,'aisha']],
    layers:{sports:[[4.76,6.09,'airStrike']],aisha:[[6.68,7.9,'roll']]},
  },
  {
    name:'Counter-Offensive · Aisha', duration:14, slow:[9,11],
    paths:{
      sports:[[0,-1.63,.93],[1.39,-1.84,1.03],[2.62,-2.45,1.41],[3.25,-2.74,1.32],[4.42,-3.52,1.39],[5.43,-3.31,.56,.37],[6.46,-2.68,.11],[7.75,-1.81,.14],[9,-1.58,.63],[10.52,-2.16,.96],[11.72,-3.37,.52],[14,-4.60,.09]],
      aisha:[[0,.65,.66],[1.39,-.61,.88],[2.62,-1.26,1.3],[3.25,-1.58,1.35],[4.42,-2.3,1.44],[5.07,-2.38,.55],[6.46,-1.55,-.06],[7.75,-.55,.44],[9,-.28,.65],[10.52,-.91,.80],[11.72,-.38,.55],[14,4.36,.37]],
    },
    cues:{
      sports:[[0,guard],[.95,block,1.45],[1.57,hit,1.45],[2.37,block,1.4],[3.1,hit,1.4],[4.03,hit,.84],[5.12,down,.81],[6.1,step,.76],[7.05,guard],[9.34,hit,1.2],[10.86,hit],[11.48,step,1.38],[13.1,guard]],
      aisha:[[0,guard],[.55,'sprint',1.28],[1.08,punch,1.62],[1.68,punch,1.43],[2.32,punch,1.51],[3.01,punch,1.56],[3.86,guard],[4.54,punch,.89],[5.38,'land',1.2,.96],[6.02,step],[7.45,guard],[8.64,punch,.88],[9.0,punch,.35,.15],[11.0,guard],[11.85,'sprint',1.51],[13.65,guard]],
    },
    shots:[[0,'side',[-.38,1.55,5.55]],[1.22,'shoulder',[2.24,1.22,4.71]],[2.37,'side',[-.65,1.63,5.46]],[3.99,'impact',[.44,.56,4.53]],[5.48,'orbit',[-2.49,1.89,5.63]],[7.82,'hero',[-1.55,1.17,3.61],'aisha'],[9,'slow',[-1.10,1.12,3.88]],[10.78,'slow',[.89,1.35,3.56]],[12.1,'orbit',[2.58,3.18,7.37]],[14,'wide',[.19,3.34,10.3]]],
    hits:[[1.31,1.29,.042,0x84d8ff],[1.94,1.34,.045,0x84d8ff],[2.59,1.34,.053,0x84d8ff],[3.26,1.12,.065,0xffad72],[4.28,.36,.08,0x7beaff],[5.06,1.03,.12,0xaedaff],[9.59,1.30,.13,0xa9ecff]],
    dust:[[.66,'aisha'],[1.47,'sports'],[4.21,'aisha'],[5.96,'sports'],[9.56,'sports'],[12.03,'aisha']],
    layers:{sports:[[4.9,6.04,'airRecoil']],aisha:[[3.73,4.67,'sweep'],[4.5,5.54,'rising'],[8.6,10.72,'signature']]},
  },
  {
    name:'Final Climax & Finisher Clash', duration:8,
    paths:{
      sports:[[0,-4.60,.09],[2.61,-4.52,.15],[3.57,-4.13,.67],[4.75,-2.02,1.3],[5.33,-1.16,1.35,.16],[6.08,-.77,1.40,.38]],
      aisha:[[0,4.36,.37],[2.59,4.38,.39],[3.57,4.02,.84],[4.75,2.01,1.38],[5.31,1.24,1.41,.19],[6.08,.79,1.36,.30]],
    },
    cues:{
      sports:[[0,guard],[1.75,block,.68],[3.13,step,1.85],[4.42,step,1.62],[5.73,punch]],
      aisha:[[0,guard],[1.18,block,.74],[3.16,'sprint',1.44],[4.39,'run',1.37],[5.73,punch]],
    },
    shots:[[0,'wide',[.19,3.34,10.3]],[1.48,'hero',[1.52,1.04,3.46],'sports'],[2.68,'hero',[-1.33,1.14,3.57],'aisha'],[3.9,'wide',[.39,3.53,10.1]],[5.15,'side',[.13,1.80,6.04]],[6.08,'impact',[-.74,1.64,3.69]],[8,'orbit',[.60,1.96,3.38]]],
    hits:[[6.08,1.67,.23,0xffc983]],
    dust:[[3.19,'sports'],[3.22,'aisha'],[4.09,'sports'],[4.34,'aisha'],[5.09,'sports'],[5.11,'aisha']],
    layers:{sports:[[.38,3.2,'charge']],aisha:[[.53,3.2,'charge']]},
    freeze:6.08,
  },
  {name:'Outro & Title Hold',duration:4},
];

export const usedClips = Object.fromEntries(['sports','aisha'].map((role)=>[
  role,[...new Set(acts.flatMap((act)=>(act.cues?.[role] || []).map((cue)=>cue[1])))],
]));

export function createCut(duration) {
  let offset=0;
  const ranges=acts.map((act,index)=>{
    const length=CUTS[duration][index];
    const range={act,index,offset,length};
    offset+=length;
    return range;
  });
  return {duration,ranges};
}

export function sampleCut(cut,time) {
  const {act,index,offset,length}=cut.ranges.findLast((range)=>time>=range.offset) || cut.ranges[0];
  const elapsed=clamp(time-offset,0,length);
  let local=elapsed/length*act.duration;
  if(act.slow && length!==act.duration) {
    const [start,end]=act.slow;
    const preserved=end-start;
    const scale=(length-preserved)/(act.duration-preserved);
    const entry=start*scale;
    if(elapsed<entry) local=elapsed/scale;
    else if(elapsed<entry+preserved) local=start+elapsed-entry;
    else local=end+(elapsed-entry-preserved)/scale;
  }
  const fight=index===5 ? acts[4] : act;
  const lastHit=fight.hits?.findLast(([at])=>at<=local);
  const held=lastHit && local<lastHit[0]+lastHit[2] ? lastHit[0] : local;
  return {
    act,fight,index,local,elapsed,length,cut,
    poseTime:index===5 ? fight.freeze : Math.min(held,fight.freeze ?? Infinity),
    title:index===5 ? smooth(elapsed/.84) : 0,
  };
}

export function samplePath(fight,role,time,target) {
  const [a,b,t]=segment(fight.paths[role],time);
  return target.set(mix(a[1],b[1],t),mix(a[3] || 0,b[3] || 0,t),mix(a[2],b[2],t));
}
