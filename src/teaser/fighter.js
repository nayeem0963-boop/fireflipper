import * as T from 'three';
import { angleMix, clamp, smooth, usedClips } from './timeline.js';

const loops=new Set(['Fight_Idle','Strafe_In_Place','walk','run','sprint','idle']);
const stripRoot=new Set(['walk','run','sprint','jump','land','slide','celebrate','idle']);
const blendTime=.13;

function inPlace(source,hips) {
  if(!stripRoot.has(source.name)) return source;
  const clip=source.clone();
  const track=clip.tracks.find((item)=>item.name===`${hips.name}.position`);
  if(track) {
    for(let i=0;i<track.values.length;i+=3) {
      track.values[i]=hips.position.x;
      track.values[i+2]=hips.position.z;
    }
  }
  return clip;
}

export function createFighter(gltf,role) {
  const model=gltf.scene;
  const bones=new Map();
  model.traverse((part)=>{
    if(part.isBone) bones.set(part.name.replace(/^mixamorig[:_]?/i,''),part);
    if(part.isMesh) {
      part.castShadow=true;
      part.frustumCulled=false;
    }
  });
  if(!bones.has('Hips')) throw new Error(`${role} is missing its hip bone.`);
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true);
  const scale=1.75/(bounds.max.y-bounds.min.y);
  const anchor=new T.Group();
  model.scale.multiplyScalar(scale);
  model.position.y-=bounds.min.y*scale;
  anchor.add(model);

  const mixer=new T.AnimationMixer(model);
  const actions=new Map();
  for(const name of usedClips[role]) {
    const source=T.AnimationClip.findByName(gltf.animations,name);
    if(!source) throw new Error(`${role} is missing the ${name} clip.`);
    const clip=inPlace(source,bones.get('Hips'));
    actions.set(name,[clip,clip.clone()].map((variant)=>{
      const action=mixer.clipAction(variant).play();
      action.paused=true;
      action.enabled=false;
      return action;
    }));
  }

  const up=new T.Vector3(0,1,0);
  const right=new T.Vector3(1,0,0);
  const forward=new T.Vector3(0,0,1);
  const localAxis=new T.Vector3();
  const worldAxis=new T.Vector3();
  const worldRotation=new T.Quaternion();
  const anchorRotation=new T.Quaternion();
  const rotation=new T.Quaternion();
  const previousRotations=new Map();

  function turn(name,axis,angle) {
    const bone=bones.get(name);
    if(!bone || Math.abs(angle)<.001) return;
    if(!previousRotations.has(bone)) previousRotations.set(bone,bone.quaternion.clone());
    bone.getWorldQuaternion(worldRotation).invert();
    worldAxis.copy(axis).applyQuaternion(anchorRotation);
    localAxis.copy(worldAxis).applyQuaternion(worldRotation);
    bone.quaternion.multiply(rotation.setFromAxisAngle(localAxis,angle));
    bone.updateMatrixWorld(true);
  }

  function layer(kind,amount,progress) {
    const pulse=amount*Math.sin(Math.PI*progress);
    if(kind==='lowKick' || kind==='sweep' || kind==='airStrike' || kind==='rising') {
      const sweep=kind==='sweep';
      const knee=kind==='rising' || kind==='airStrike';
      const extension=smooth((progress-.17)/.31)*(1-smooth((progress-.63)/.36))*amount;
      turn('Hips',up,extension*(sweep ? -.48 : .19));
      turn('RightUpLeg',right,-extension*(knee ? 1.17 : sweep ? .74 : .88));
      turn('RightLeg',right,extension*(knee ? .89 : -.21));
      turn('RightUpLeg',forward,extension*(sweep ? -.43 : -.15));
      turn('LeftUpLeg',right,extension*.19);
      return;
    }
    const torso=role==='sports' ? 'Spine2' : 'Spine';
    switch(kind) {
      case 'warmup':
        turn(torso,up,.22*pulse*Math.sin(progress*14));
        turn('LeftArm',right,-.36*pulse);
        break;
      case 'feint':
        turn(torso,up,.25*pulse);
        turn('RightArm',right,-.41*pulse);
        break;
      case 'evade':
        turn(torso,forward,-.35*pulse);
        turn('Head',forward,.14*pulse);
        break;
      case 'jab':
        turn(torso,up,-.29*pulse);
        turn('LeftArm',right,-.37*pulse);
        break;
      case 'roll':
        turn(torso,forward,1.0*pulse);
        turn('RightUpLeg',right,-.65*pulse);
        turn('RightLeg',right,.75*pulse);
        break;
      case 'airRecoil':
        turn(torso,right,-.38*pulse);
        turn('LeftUpLeg',right,-.59*pulse);
        break;
      case 'signature':
        turn(torso,up,.31*pulse);
        turn(torso,right,.15*pulse);
        break;
      case 'charge':
        turn(torso,right,.20*pulse);
        turn('LeftArm',forward,-.36*pulse);
        turn('RightArm',forward,.38*pulse);
        break;
    }
  }

  return {
    anchor,
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(model); },
    seek(fight,time,position,opponent) {
      for(const [bone,base] of previousRotations) bone.quaternion.copy(base);
      previousRotations.clear();
      anchor.position.copy(position);
      const heading=Math.atan2(opponent.x-position.x,opponent.z-position.z);
      anchor.rotation.y=angleMix(role==='sports' ? Math.PI/2 : -Math.PI/2,heading,.96);
      anchorRotation.copy(anchor.quaternion);

      const cues=fight.cues[role];
      const next=cues.findIndex(([at])=>at>time);
      const index=next<0 ? cues.length-1 : Math.max(0,next-1);
      const current=cues[index];
      const weight=index ? smooth((time-current[0])/blendTime) : 1;
      for(const pair of actions.values()) for(const action of pair) action.enabled=false;
      function sample(cue,cueIndex,contribution) {
        const [start,name,rate=1,offset=0]=cue;
        // Adjacent cues may restart the same clip. Use the other instance for crossfade.
        const first=cues.findLastIndex((item,i)=>i<cueIndex && item[1]!==name)+1;
        const action=actions.get(name)[(cueIndex-first)%2];
        const duration=action.getClip().duration;
        const local=Math.max(0,time-start)*rate+offset;
        action.time=loops.has(name) ? local%duration : clamp(local,0,duration);
        action.enabled=true;
        action.setEffectiveWeight(contribution);
      }
      if(weight<1) sample(cues[index-1],index-1,1-weight);
      sample(current,index,weight);
      mixer.update(0);
      anchor.updateMatrixWorld(true);
      const tracking=.09*Math.sin(heading-anchor.rotation.y);
      turn('Head',up,tracking);
      turn(role==='sports' ? 'Spine2' : 'Spine',up,tracking*.45);
      for(const [start,end,kind] of fight.layers[role]) {
        if(time>=start && time<end) layer(kind,1,(time-start)/(end-start));
      }
    },
  };
}
