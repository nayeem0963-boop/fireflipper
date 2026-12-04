import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { advanceCity, nearCar } from './simulation.js';
import { BLOCKS, COLLIDERS } from './world.js';
import CourierAvatar from './CourierAvatar.jsx';
import Hatchback from './Hatchback.jsx';
import ModelFallback from './ModelFallback.jsx';
import { COURIER_OBJECTIVES, courierPrompt } from './courier.js';
import { District, ObjectiveBeacon } from './District.jsx';

function Box({ x = 0, y = 0, z = 0, width, height, depth, color }) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function keepCameraClear(target, desired) {
  for (let step = 1; step <= 24; step++) {
    const t = step / 24;
    const x = target.x + (desired.x - target.x) * t;
    const y = target.y + (desired.y - target.y) * t;
    const z = target.z + (desired.z - target.z) * t;
    const blocked = COLLIDERS.some((box) => y < box.height + 0.25
      && Math.abs(x - box.x) < box.width / 2 + 0.35
      && Math.abs(z - box.z) < box.depth / 2 + 0.35);
    if (blocked) return desired.lerp(target, 1 - (step - 1) / 24);
  }
  return desired;
}

function Actors({ simulation, input, onStatus, stage }) {
  const playerMesh = useRef(null);
  const walking = useRef(false);
  const carMesh = useRef(null);
  const wheels = useRef({ travel: 0, turn: 0 });
  const rig = useRef({
    target: new Vector3(), desired: new Vector3(), angle: 0, last: '', elapsed: 0,
  });

  useFrame(({ camera }, delta) => {
    const state = simulation.current;
    const view = rig.current;
    const { x: previousX, z: previousZ } = state.player;
    view.elapsed += Math.min(delta, 0.08);
    const stepped = view.elapsed >= 1 / 120;
    while (view.elapsed >= 1 / 120) {
      const { x, z } = state.car;
      advanceCity(state, input.current.actions, 1 / 120);
      const { x: nextX, z: nextZ, speed } = state.car;
      wheels.current.travel += Math.hypot(nextX - x, nextZ - z) * Math.sign(speed);
      view.elapsed -= 1 / 120;
    }

    const { player, car, driving } = state;
    playerMesh.current.visible = !driving;
    if (stepped) walking.current = !driving && (player.x !== previousX || player.z !== previousZ);
    const onSidewalk = BLOCKS.some(({ x, z }) => Math.abs(player.x - x) <= 11.5 && Math.abs(player.z - z) <= 11.5);
    playerMesh.current.position.set(player.x, onSidewalk ? 0.11 : 0, player.z);
    playerMesh.current.rotation.y = -player.heading;
    const onCarSidewalk = BLOCKS.some(({ x, z }) => Math.abs(car.x - x) <= 11.5 && Math.abs(car.z - z) <= 11.5);
    carMesh.current.position.set(car.x, onCarSidewalk ? 0.11 : 0, car.z);
    const { actions } = input.current;
    wheels.current.turn = driving ? Number(actions.has('right')) - Number(actions.has('left')) : 0;
    carMesh.current.rotation.y = -car.heading;

    const follow = driving ? car : player;
    const angle = (driving ? car.heading : 0) - view.angle;
    view.angle += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-6 * delta));
    const distance = driving ? 7.4 : 6.6;
    view.target.set(follow.x, driving ? 1.55 : 1.4, follow.z);
    view.desired.set(follow.x - Math.sin(view.angle) * distance, driving ? 5.4 : 4.6,
      follow.z + Math.cos(view.angle) * distance);
    keepCameraClear(view.target, view.desired);
    camera.position.lerp(view.desired, 1 - Math.exp(-12 * delta));
    keepCameraClear(view.target, camera.position);
    camera.lookAt(view.target);

    const objective = COURIER_OBJECTIVES[state.courier];
    const prompt = courierPrompt(state);
    const bearing = objective
      ? Math.atan2(objective.x - follow.x, follow.z - objective.z) - view.angle
      : 0;
    const direction = Math.round(bearing * 12 / Math.PI) * 15;
    const arena = COURIER_OBJECTIVES.deliver;
    const status = {
      nearArena: !driving && Math.hypot(player.x - arena.x, player.z - arena.z) <= 5,
      driving,
      near: !driving && nearCar(state),
      speed: driving ? Math.round(Math.abs(car.speed) * 3.6) : 0,
      notice: state.notice,
      stage: state.courier,
      prompt,
      direction,
    };
    const signature = `${status.driving}|${status.near}|${status.nearArena}|${status.speed}|${status.notice}|${status.stage}|${prompt?.distance}|${prompt?.action}|${direction}`;
    if (signature !== view.last) {
      view.last = signature;
      onStatus(status);
    }
  });

  return (
    <>
      <ObjectiveBeacon stage={stage} />
      <group ref={playerMesh}>
        <CourierAvatar movement={walking} fallback={(
          <>
            <Box y={0.35} width={0.52} height={0.62} depth={0.38} color="#27394e" />
            <Box y={0.9} width={0.68} height={0.6} depth={0.43} color="#27a7a0" />
            <Box y={1.38} width={0.4} height={0.42} depth={0.4} color="#f3c091" />
          </>
        )} />
      </group>
      <group ref={carMesh}>
        <ModelFallback fallback={(
          <>
            <Box y={0.48} width={1.77} height={0.59} depth={3.7} color="#ed6b36" />
            <Box y={0.93} z={0.14} width={1.53} height={0.45} depth={1.74} color="#273c50" />
            {[-0.82, 0.82].flatMap((x) => [-1.17, 1.17].map((z) => (
              <Box key={`${x},${z}`} x={x} y={0.24} z={z} width={0.36} height={0.46} depth={0.65} color="#1f2531" />
            )))}
            {[-0.63, 0.63].map((x) => (
              <Box key={x} x={x} y={0.52} z={-1.86} width={0.34} height={0.16} depth={0.08} color="#ffe8ad" />
            ))}
          </>
        )}>
          <Hatchback motion={wheels} />
        </ModelFallback>
      </group>
    </>
  );
}

function AdaptiveResolution() {
  const sample = useRef({ seconds: 0, frames: 0, steady: 0 });

  useFrame(({ viewport, setDpr }, delta) => {
    const windowSample = sample.current;
    if (delta > 0.35 || document.hidden) {
      Object.assign(windowSample, { seconds: 0, frames: 0, steady: 0 });
      return;
    }
    windowSample.seconds += delta;
    windowSample.frames++;
    if (windowSample.seconds < 1.25) return;

    const fps = windowSample.frames / windowSample.seconds;
    const ceiling = Math.min(window.devicePixelRatio || 1, 1.25);
    if (fps < 43 && viewport.dpr > 0.7) {
      setDpr(Math.max(0.7, viewport.dpr - 0.15));
      windowSample.steady = 0;
    } else if (fps >= 57 && viewport.dpr < ceiling) {
      windowSample.steady++;
      if (windowSample.steady >= 4) {
        setDpr(Math.min(ceiling, viewport.dpr + 0.1));
        windowSample.steady = 0;
      }
    } else {
      windowSample.steady = 0;
    }
    windowSample.seconds = 0;
    windowSample.frames = 0;
  });

  return null;
}

export default function CityScene(props) {
  return (
    <Canvas camera={{ position: [0, 4.6, 16.6], fov: 55, near: 0.1, far: 125 }} dpr={[1, 1.25]}
      fallback={<p className="city-loading">Fire Flipper City needs WebGL.</p>}
      gl={{ powerPreference: 'high-performance' }}>
      <color attach="background" args={['#e7a496']} />
      <fog attach="fog" args={['#e7a496', 45, 110]} />
      <hemisphereLight args={['#ffddbb', '#887095', 2.15]} />
      <directionalLight position={[-12, 19, 8]} color="#ffd9a1" intensity={2.35} />
      <District stage={props.stage} />
      <AdaptiveResolution />
      <Actors {...props} />
    </Canvas>
  );
}
