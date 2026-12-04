import { Vector3 } from 'three';
import { clamp, mix, segment, smooth } from './timeline.js';

const fovs={wide:39,side:36,orbit:40,hero:37,shoulder:41,impact:41,slow:38};

export function createCameraDirector(camera) {
  const center=new Vector3();
  const eye=new Vector3();
  const aim=new Vector3();
  const fromEye=new Vector3();
  const toEye=new Vector3();
  const fromAim=new Vector3();
  const toAim=new Vector3();

  function place(shot,positions,targetEye,targetAim) {
    const [,type,offset,subject]=shot;
    const pivot=subject ? positions[subject] : center;
    const height=type==='hero' || type==='slow' ? 1.15 : 1.03;
    targetAim.set(pivot.x,height+pivot.y*.55,pivot.z);
    targetEye.set(pivot.x+offset[0],offset[1]+pivot.y*.6,pivot.z+offset[2]);
  }

  return (beat,positions,portrait)=>{
    center.copy(positions.sports).lerp(positions.aisha,.5);
    let fov;
    if(beat.index===5) {
      const orbit=smooth(beat.elapsed/beat.length)*Math.PI*2+.18;
      const radius=3.42+(portrait ? .56 : 0);
      eye.set(center.x+Math.sin(orbit)*radius,1.96+.43*Math.sin(orbit-.18)**2,center.z+Math.cos(orbit)*radius);
      aim.set(center.x,1.29,center.z);
      fov=41;
    } else {
      const [a,b,blend]=segment(beat.act.shots,beat.local);
      place(a,positions,fromEye,fromAim);
      place(b,positions,toEye,toAim);
      eye.copy(fromEye).lerp(toEye,blend);
      aim.copy(fromAim).lerp(toAim,blend);
      fov=mix(fovs[a[1]],fovs[b[1]],blend);
      if(portrait) {
        // Pull back for wider two-shots while preserving the hero framing.
        const spread=positions.sports.distanceTo(positions.aisha);
        const pull=(a[3] && b[3]) ? .24 : clamp(spread*.25,.55,2.5);
        eye.z+=pull;
      }
    }
    const hit=beat.index<5 && beat.act.hits?.findLast(([at])=>at<=beat.local);
    if(hit) {
      const age=beat.local-hit[0];
      const shake=(1-clamp(age/.26))**2*(hit[2]>.1 ? .125 : .063);
      eye.x+=Math.sin(age*97)*shake;
      eye.y+=Math.sin(age*119)*shake*.73;
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.fov=fov+(portrait ? 18 : 0);
    camera.updateProjectionMatrix();
    return camera.position.distanceTo(aim);
  };
}
