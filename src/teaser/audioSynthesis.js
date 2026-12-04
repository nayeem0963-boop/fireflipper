const RATE=32000;
const TAU=2*Math.PI;
const beat=60/148;

function noise(seed) {
  let value=seed;
  return ()=>{
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return value/2147483648-1;
  };
}

function clip(context,seconds,sample) {
  const buffer=context.createBuffer(1,Math.ceil(seconds*RATE),RATE);
  const out=buffer.getChannelData(0);
  for(let i=0;i<out.length;i++) out[i]=Math.tanh(sample(i/RATE));
  return buffer;
}

export function synthesizeEffects(context) {
  const result={};
  const random=noise(0x41a85);
  const burst=(time,decay)=>random()*Math.exp(-time*decay);
  const thump=(time,pitch,decay)=>Math.sin(TAU*(pitch*time+1.7*(1-Math.exp(-55*time))))*Math.exp(-time*decay);
  const edge=(time,duration)=>Math.sin(Math.PI*Math.min(1,time/duration))**1.25;

  result.body=clip(context,.31,(t)=>1.05*thump(t,54,14)+.70*burst(t,47)+.23*burst(t,14));
  result.kick=clip(context,.43,(t)=>1.14*thump(t,39,10)+.81*burst(t,31)+.27*thump(t,123,37));
  result.guard=clip(context,.24,(t)=>.60*burst(t,39)+.52*thump(t,94,27)+.22*Math.sin(TAU*475*t)*Math.exp(-55*t));
  result.landing=clip(context,.36,(t)=>.94*thump(t,42,14)+.49*burst(t,19));
  result.step=clip(context,.20,(t)=>.55*thump(t,71,25)+.28*burst(t,31));
  let low=0;
  result.sweep=clip(context,.39,(t)=>{
    const white=random();
    low+=(.075+.32*t/.39)*(white-low);
    return edge(t,.39)*((white-low)*.43+low*.78+Math.sin(TAU*(122*t+465*t*t))*.18);
  });
  result.hurt=clip(context,.38,(t)=>{
    const voice=91*t+3.8*(1-Math.exp(-9*t));
    const flutter=.72+.28*Math.sin(TAU*28*t);
    return edge(t,.38)*flutter*(.32*Math.sin(TAU*voice)+.25*Math.sin(TAU*3*voice)+.13*Math.sin(TAU*6*voice)+.15*random());
  });
  result.charge=clip(context,1.18,(t)=>{
    const phase=180*t+440*t*t+130*t*t*t;
    return edge(t,1.18)*(.34*Math.sin(TAU*phase)+.18*Math.sin(TAU*phase*1.505)+.07*random())*(.69+.31*Math.sin(TAU*(9*t+7*t*t)));
  });
  result.blast=clip(context,.81,(t)=>.93*thump(t,36,7)+.35*burst(t,7)+.34*Math.sin(TAU*(147*t+3*(1-Math.exp(-16*t))))*Math.exp(-t*6));
  result.clash=clip(context,.69,(t)=>1.22*thump(t,32,7)+.56*burst(t,18)+.24*Math.sin(TAU*294*t)*Math.exp(-9*t));
  return result;
}

export function synthesizeScore(context) {
  // Original 16-bar, 148 BPM synth/action loop. Bass, drum fills, arps and a
  // half-time brass-like hook are rendered into one seekable stereo buffer.
  const bars=16;
  const frames=Math.round(RATE*beat*4*bars);
  const score=context.createBuffer(2,frames,RATE);
  const left=score.getChannelData(0),right=score.getChannelData(1);
  const random=noise(0x978bfa);
  const midi=(note)=>440*2**((note-69)/12);
  function voice(start,length,level,pan,wave) {
    const offset=Math.round(start*RATE);
    const p=Math.sqrt((1-pan)/2),q=Math.sqrt((1+pan)/2);
    for(let i=0;i<Math.round(length*RATE);i++) {
      const t=i/RATE;
      const envelope=Math.min(1,t/.006,(length-t)/.032);
      const value=wave(t)*level*envelope;
      const index=(offset+i)%frames;
      left[index]+=value*p;
      right[index]+=value*q;
    }
  }
  const progression=[42,38,45,40];
  for(let bar=0;bar<bars;bar++) {
    const root=progression[Math.floor(bar/2)%4];
    const time=bar*4*beat;
    const build=bar%8>=4;
    for(const hit of (bar%4===3 ? [0,1.25,2,2.75,3.5] : [0,1.5,2,3.25])) {
      voice(time+hit*beat,.19,.59,0,(t)=>Math.sin(TAU*(44*t+2.6*(1-Math.exp(-42*t))))*Math.exp(-t*24));
    }
    for(const hit of [1,3,...(bar%4===3 ? [3.5,3.75] : [])]) {
      voice(time+hit*beat,.17,.37,-.09,(t)=>(random()*.82+Math.sin(TAU*159*t)*.29)*Math.exp(-t*20));
    }
    for(let step=0;step<16;step++) {
      const at=time+step*beat/4;
      voice(at,step%4===2 ? .10 : .047,step%2 ? .093 : .155,step%2 ? .42 : -.29,(t)=>random()*Math.exp(-t*44));
      if(step%4===3 && !build) continue;
      const pitch=midi(root-12+(step%8===6 ? 12 : 0));
      voice(at,.10,.27,0,(t)=>{
        const phase=TAU*pitch*t;
        return (Math.sin(phase)+.29*Math.sin(phase*2)+.17*Math.sin(phase*3))*Math.exp(-t*9);
      });
      if(step%2===0 && (build || step%4===2)) {
        const arp=midi(root+24+[0,7,12,3,10,7,15,12][step/2]);
        voice(at,.20,build ? .115 : .071,step%4===0 ? -.64 : .64,
          (t)=>(Math.sin(TAU*arp*t+.84*Math.sin(TAU*arp*2*t))+.24*Math.sin(TAU*arp*.997*t))*Math.exp(-t*9));
      }
    }
    for(const [i,interval] of [0,7,12].entries()) {
      const chord=midi(root+12+interval);
      voice(time,.97,build ? .13 : .085,(i-1)*.56,(t)=>{
        const phase=TAU*chord*t;
        return (.61*Math.sin(phase)+.24*Math.sin(phase*2.005)+.15*Math.sin(phase*3.006))*Math.exp(-t*1.9);
      });
    }
    if(bar%4===3) voice(time+3*beat,.44,.17,.25,(t)=>random()*Math.sin(Math.PI*t/.44));
  }
  for(let i=0;i<frames;i++) {
    left[i]=Math.tanh(left[i]*1.22);
    right[i]=Math.tanh(right[i]*1.22);
  }
  return score;
}
