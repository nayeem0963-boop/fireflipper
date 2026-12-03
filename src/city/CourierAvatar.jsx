import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AnimationClip, AnimationMixer, Quaternion } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

class AvatarBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function makeStandingPose(walk) {
  // Average opposite strides to relax the limbs without introducing another downloaded clip.
  const tracks = walk.tracks.map((track) => {
    const stride = track.createInterpolant();
    const first = stride.evaluate(walk.duration * 0.25).slice();
    const second = stride.evaluate(walk.duration * 0.75);
    if (track.ValueTypeName === 'quaternion') {
      new Quaternion().fromArray(first).slerp(new Quaternion().fromArray(second), 0.5).toArray(first);
    } else {
      for (let i = 0; i < first.length; i++) first[i] = (first[i] + second[i]) / 2;
    }
    return new track.constructor(track.name, [0], first);
  });
  return new AnimationClip('Standing', 1, tracks);
}

function CourierModel({ movement }) {
  const { scene, animations } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/courier.glb`);
  const model = useMemo(() => clone(scene), [scene]);
  const actions = useRef(null);

  useEffect(() => {
    const mixer = new AnimationMixer(model);
    const walkClip = animations.find((clip) => clip.name === 'Walking');
    const walk = mixer.clipAction(walkClip);
    const stand = mixer.clipAction(makeStandingPose(walkClip));
    stand.play();
    actions.current = { mixer, walk, stand, active: stand };
    return () => {
      actions.current = null;
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    };
  }, [model, animations]);

  useFrame((_, delta) => {
    const animation = actions.current;
    if (!animation) return;
    const { mixer, walk, stand, active } = animation;
    const next = movement.current ? walk : stand;
    if (active !== next) {
      active.fadeOut(0.16);
      next.reset().fadeIn(0.16).play();
      animation.active = next;
    }
    walk.setEffectiveTimeScale(1.35);
    mixer.update(Math.min(delta, 0.08));
  });

  // The exported character faces +Z while the city actor faces -Z.
  return <primitive object={model} rotation-y={Math.PI} />;
}

export default function CourierAvatar({ movement, fallback }) {
  return (
    <AvatarBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <CourierModel movement={movement} />
      </Suspense>
    </AvatarBoundary>
  );
}
