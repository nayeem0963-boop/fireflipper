import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AnimationMixer, LoopOnce } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { DIFFICULTIES } from './bout.js';

const clips = {
  idle: 'Fight_Idle', step: 'Strafe_In_Place', punch: 'Punch', recover: 'Punch',
  block: 'Block', hit: 'Hit_Reaction', down: 'Knockdown',
};

export default function Fighter({ match, role, asset, facing }) {
  const { scene, animations } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/${asset}.glb`);
  const model = useMemo(() => clone(scene), [scene]);
  const mesh = useRef(null);
  const animation = useRef(null);

  useEffect(() => {
    const mixer = new AnimationMixer(model);
    const actions = Object.fromEntries(animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
    for (const name of ['Punch', 'Block', 'Hit_Reaction', 'Knockdown']) {
      actions[name].setLoop(LoopOnce, 1);
      actions[name].clampWhenFinished = true;
    }
    animation.current = { mixer, actions, active: null, fighter: null, pose: null };
    return () => {
      animation.current = null;
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    };
  }, [animations, model]);

  useFrame((_, delta) => {
    const fighter = match.current.bout[role];
    mesh.current.position.x = fighter.x;
    const state = animation.current;
    if (!state) return;
    const next = state.actions[clips[fighter.pose]];
    if (state.active !== next || fighter !== state.fighter || (fighter.pose === 'punch' && state.pose === 'recover')) {
      if (state.active !== next) state.active?.fadeOut(0.08);
      const difficulty = match.current.bout.difficulty;
      const pace = role === 'rival' && fighter.pose === 'punch'
        ? DIFFICULTIES.standard.windup / DIFFICULTIES[difficulty].windup : 1;
      next.reset().setEffectiveTimeScale(pace).fadeIn(0.08).play();
      state.active = next;
    }
    state.fighter = fighter;
    state.pose = fighter.pose;
    state.mixer.update(Math.min(delta, 0.08));
  });

  return (
    <group ref={mesh}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} scale={[0.51, 0.34, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#211624" transparent opacity={0.52} depthWrite={false} />
      </mesh>
      <primitive object={model} rotation-y={facing} />
    </group>
  );
}
