import * as T from 'three';
import { clamp, samplePath, smooth } from './timeline.js';

export function createEffects(scene) {
  const strikeGeometry=new T.BoxGeometry(.016,.016,1);
  const dotGeometry=new T.OctahedronGeometry(1);
  const axis=new T.Vector3(0,0,1);
  const contact=new T.Vector3();
  const source=new T.Vector3();
  const other=new T.Vector3();
  const flash=new T.PointLight(0xffb572,0,4);
  const auras=['#ff723f','#66dfff'].map((color)=>{
    const light=new T.PointLight(color,0,4.7);
    scene.add(light);
    return light;
  });
  scene.add(flash);
  function particle(geometry,color,additive=false) {
    const material=new T.MeshBasicMaterial({
      color,transparent:true,depthWrite:false,toneMapped:false,
      blending:additive ? T.AdditiveBlending : T.NormalBlending,
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  }
  const sparks=Array.from({length:24},(_,index)=>{
    const direction=new T.Vector3(Math.cos(index*2.4),Math.sin(index*2.4),Math.sin(index*3.81)*.8).normalize();
    const mesh=particle(strikeGeometry,0xffc679,true);
    mesh.quaternion.setFromUnitVectors(axis,direction);
    return {mesh,direction,speed:.91+(index*7%17)*.11};
  });
  const ring=particle(new T.RingGeometry(.91,1,56),0xffe0a2,true);
  ring.material.side=T.DoubleSide;
  const puffs=Array.from({length:18},()=>particle(dotGeometry,0xceb4a7));
  const motes=Array.from({length:24},(_,i)=>particle(dotGeometry,i<12 ? 0xff7f4d : 0x8eeaff,true));

  return (beat,camera,positions)=>{
    const visualTime=beat.index===5 ? beat.fight.duration+beat.elapsed : beat.local;
    const event=beat.fight.hits?.findLast(([at])=>at<=visualTime);
    const age=event ? visualTime-event[0] : Infinity;
    const clash=beat.fight.freeze && event?.[0]===beat.fight.freeze;
    const lifetime=clash ? 4.6 : .38;
    const hitLive=age<lifetime;
    if(hitLive) {
      const [at,height,,color]=event;
      samplePath(beat.fight,'sports',at,contact);
      samplePath(beat.fight,'aisha',at,other);
      contact.lerp(other,.5);
      contact.y=height;
      flash.position.copy(contact);
      flash.color.setHex(color);
    }
    flash.intensity=hitLive ? (clash ? 16 : 10)*Math.exp(-age*15) : 0;
    ring.visible=hitLive && age<(clash ? .85 : .29);
    if(ring.visible) {
      ring.position.copy(contact);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(.08+age*(clash ? 3.6 : 1.75));
      ring.material.color.setHex(event[3]);
      ring.material.opacity=.88*(1-age/(clash ? .85 : .29));
    }
    for(const {mesh,direction,speed} of sparks) {
      mesh.visible=hitLive;
      if(!hitLive) continue;
      const travel=clash ? Math.min(age,.26)+Math.max(0,age-.26)*.085 : age;
      mesh.position.copy(contact).addScaledVector(direction,.08+travel*speed);
      mesh.position.y-=travel*travel*1.55;
      mesh.scale.z=(clash ? .22 : .13)*speed;
      mesh.material.color.setHex(event[3]);
      mesh.material.opacity=(1-age/lifetime)*(clash ? .88 : 1);
    }

    const dust=beat.index!==5 && beat.fight.dust?.filter(([at])=>at<=beat.local && beat.local-at<.62).slice(-2);
    for(let i=0;i<puffs.length;i++) {
      const mesh=puffs[i];
      const emission=dust?.[Math.floor(i/9)];
      mesh.visible=Boolean(emission);
      if(!emission) continue;
      const [at,role]=emission;
      const t=clamp((beat.local-at)/.62);
      samplePath(beat.fight,role,at,source);
      const angle=i*2.4;
      const radius=.12+t*(.47+(i%4)*.11);
      mesh.position.set(source.x+Math.cos(angle)*radius,.028+t*(.12+(i%3)*.07),source.z+Math.sin(angle)*radius);
      mesh.scale.set(.032+t*.17,.022+t*.11,.035+t*.17);
      mesh.material.opacity=.26*(1-t)**1.5;
    }

    const charge=beat.index===4 ? smooth((beat.local-.36)/1.05)*(1-smooth((beat.local-3.28)/1.7)) :
      beat.index===3 ? .65*smooth((beat.local-8.3)/.64)*(1-smooth((beat.local-9.75)/1.1)) : 0;
    for(let i=0;i<auras.length;i++) {
      const role=i===0 ? 'sports' : 'aisha';
      const light=auras[i];
      const active=beat.index===3 && i===0 ? 0 : charge;
      light.position.copy(positions[role]);
      light.position.y+=1.03;
      light.intensity=active*(11+2*Math.sin(visualTime*13));
      for(let j=0;j<12;j++) {
        const mesh=motes[i*12+j];
        mesh.visible=active>.01;
        if(!mesh.visible) continue;
        const angle=j*2.4+visualTime*2.6;
        const rise=(visualTime*.92+j*.17)%1;
        const radius=.59-rise*.26;
        mesh.position.copy(positions[role]);
        mesh.position.x+=Math.cos(angle)*radius;
        mesh.position.y+=.09+rise*1.8;
        mesh.position.z+=Math.sin(angle)*radius;
        mesh.scale.setScalar(.023+(j%3)*.011);
        mesh.material.opacity=active*Math.sin(rise*Math.PI);
      }
    }
  };
}

