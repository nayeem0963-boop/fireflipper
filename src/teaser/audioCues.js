import { clamp, samplePath } from './timeline.js';

// Master timeline: entrance (0–8), spacing (8–20), rushdown (20–34), comeback
// (34–48), charge/clash (48–56), then an outro without new strikes (56–60).
const accents = [
  [[1.3,'step','sports'],[1.86,'step','sports'],[3.25,'sweep','sports'],[3.85,'sweep','aisha'],[6.09,'step','aisha']],
  [[2.52,'sweep','sports'],[3.24,'sweep','aisha'],[8.46,'step','sports'],[9.10,'step','aisha']],
  [[4.79,'sweep','sports'],[6.91,'sweep','aisha'],[7.40,'step','aisha']],
  [[8.52,'charge','aisha'],[9.59,'blast','aisha'],[11.91,'sweep','aisha']],
  [[.50,'charge','sports'],[.95,'charge','aisha'],[3.48,'sweep','sports'],[3.75,'sweep','aisha'],[6.08,'blast']],
  [],
];
const attackers = [
  [], ['sports','aisha','sports','aisha'], ['sports','sports','sports','sports'],
  ['aisha','aisha','aisha','aisha','aisha','aisha','aisha'], ['sports'], [],
];
const impactVariants = [
  [], ['guard','body','kick','guard'], ['guard','body','kick','landing'],
  ['guard','body','guard','body','kick','kick','body'], ['clash'], [],
];

function audioStamp(range, local) {
  const { act,length,offset }=range;
  if(!act.slow) return offset+local/act.duration*length;
  // The same two seconds of signature slow motion are preserved in every cut.
  const [start,end]=act.slow;
  const scale=(length-(end-start))/(act.duration-(end-start));
  return offset + (local<start ? local*scale : local<end ? start*scale+local-start : (local-(end-start))*scale+end-start);
}

export function makeAudioCues(cut) {
  const events=[];
  const left={ set(x,y,z) { Object.assign(this,{x,y,z}); return this; } };
  const right={ ...left };
  for(const range of cut.ranges) {
    const {act,index}=range;
    function emit(time,kind,role,level,rate=1,duck=0) {
      samplePath(act,role || 'sports',time,left);
      if(!role) {
        samplePath(act,'aisha',time,right);
        left.x=(left.x+right.x)/2;
        left.z=(left.z+right.z)/2;
      }
      events.push({time:audioStamp(range,time),kind,x:left.x,z:left.z,level,rate,duck});
    }
    // Every contact uses its existing particle/hit-stop timestamp. Only landings
    // and confirmed hits get a body/grunt layer. Blocks use a separate dry crack.
    for(const [i,[time,,stop]] of (act.hits || []).entries()) {
      const role=attackers[index][i];
      const variant=impactVariants[index][i];
      const heavy=stop>=.1;
      emit(Math.max(0,time-(index===3 && i===6 ? .42 : .18)),'sweep',role,heavy ? .57 : .33,heavy ? .80 : 1.15);
      emit(time,variant,undefined,heavy ? .94 : .68,heavy ? .9 : 1.06,heavy ? .48 : .22);
      if(variant==='body' || variant==='kick') {
        emit(time+.026,'hurt',role==='sports' ? 'aisha' : 'sports',heavy ? .77 : .48,role==='sports' ? 1.27 : .88);
      }
    }
    // Footfalls follow the same world-space launch and touchdown cues as the dust.
    for(const [time,role] of act.dust || []) emit(time,'step',role,.45);
    for(const [time,kind,role] of accents[index]) emit(time,kind,role,kind==='blast' ? .91 : .66);
  }
  return events.sort((a,b)=>a.time-b.time);
}

export function soundtrackLevel(cut,time) {
  const rise=clamp(time/1.4);
  const fall=clamp((cut.duration-time)/2.25);
  const finale=cut.ranges[4];
  const swell=clamp((time-finale.offset)/Math.max(1,finale.length*.7));
  return (.53+.31*time/cut.duration+.37*swell)*rise*fall;
}
