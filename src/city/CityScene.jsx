import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { advanceCity, nearCar } from './simulation.js';
import { BLOCKS, BUILDINGS, COLLIDERS, GARAGE } from './world.js';

function Box({ x = 0, y = 0, z = 0, width, height, depth, color }) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function StreetGrid() {
  return (
    <>
      <Box y={-0.15} width={82} height={0.3} depth={82} color="#404957" />
      {BLOCKS.map(({ x, z }) => (
        <Box key={`${x},${z}`} x={x} z={z} y={0.055} width={23} height={0.11} depth={23} color="#a7a8a7" />
      ))}
      {BUILDINGS.map((box) => <Box key={`${box.x},${box.z}`} {...box} y={box.height / 2} />)}
      {GARAGE.map((box) => <Box key={`${box.x},${box.z}`} {...box} y={box.height / 2} color="#576f72" />)}
      <Box x={12} y={3.4} z={21} width={9.7} height={0.3} depth={8.6} color="#488082" />
      {[-34, 0, 34].flatMap((road) => [-26, -18, -10, 10, 18, 26].map((mark) => (
        <group key={`${road},${mark}`}>
          <Box x={road} z={mark} y={0.01} width={0.13} height={0.02} depth={2.8} color="#ead69c" />
          <Box x={mark} z={road} y={0.01} width={2.8} height={0.02} depth={0.13} color="#ead69c" />
        </group>
      )))}
      {[-41, 41].map((edge) => (
        <group key={edge}>
          <Box x={edge} y={0.24} width={0.35} height={0.48} depth={82} color="#768493" />
          <Box z={edge} y={0.24} width={82} height={0.48} depth={0.35} color="#768493" />
        </group>
      ))}
    </>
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

function Actors({ simulation, input, onStatus }) {
  const playerMesh = useRef(null);
  const carMesh = useRef(null);
  const rig = useRef({
    target: new Vector3(), desired: new Vector3(), angle: 0, last: '', elapsed: 0,
  });

  useFrame(({ camera }, delta) => {
    const state = simulation.current;
    const view = rig.current;
    view.elapsed += Math.min(delta, 0.08);
    while (view.elapsed >= 1 / 120) {
      advanceCity(state, input.current.actions, 1 / 120);
      view.elapsed -= 1 / 120;
    }

    const { player, car, driving } = state;
    playerMesh.current.visible = !driving;
    playerMesh.current.position.set(player.x, 0.11, player.z);
    playerMesh.current.rotation.y = -player.heading;
    carMesh.current.position.set(car.x, 0.11, car.z);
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

    const status = {
      driving,
      near: !driving && nearCar(state),
      speed: driving ? Math.round(Math.abs(car.speed) * 3.6) : 0,
      notice: state.notice,
    };
    const signature = `${status.driving}|${status.near}|${status.speed}|${status.notice}`;
    if (signature !== view.last) {
      view.last = signature;
      onStatus(status);
    }
  });

  return (
    <>
      <group ref={playerMesh}>
        <Box y={0.35} width={0.52} height={0.62} depth={0.38} color="#27394e" />
        <Box y={0.9} width={0.68} height={0.6} depth={0.43} color="#27a7a0" />
        <Box y={1.38} width={0.4} height={0.42} depth={0.4} color="#f3c091" />
      </group>
      <group ref={carMesh}>
        <Box y={0.48} width={1.77} height={0.59} depth={3.7} color="#ed6b36" />
        <Box y={0.93} z={0.14} width={1.53} height={0.45} depth={1.74} color="#273c50" />
        {[-0.82, 0.82].flatMap((x) => [-1.17, 1.17].map((z) => (
          <Box key={`${x},${z}`} x={x} y={0.24} z={z} width={0.36} height={0.46} depth={0.65} color="#1f2531" />
        )))}
        {[-0.63, 0.63].map((x) => (
          <Box key={x} x={x} y={0.52} z={-1.86} width={0.34} height={0.16} depth={0.08} color="#ffe8ad" />
        ))}
      </group>
    </>
  );
}

export default function CityScene(props) {
  return (
    <Canvas camera={{ position: [0, 4.6, 16.6], fov: 55, near: 0.1, far: 125 }} dpr={[1, 1.5]}
      fallback={<p className="city-loading">Fire Flipper City needs WebGL.</p>}
      gl={{ powerPreference: 'high-performance' }}>
      <color attach="background" args={['#a8b9cc']} />
      <fog attach="fog" args={['#a8b9cc', 36, 111]} />
      <hemisphereLight args={['#eaf3ff', '#817878', 2.1]} />
      <directionalLight position={[-12, 19, 8]} intensity={2.0} />
      <StreetGrid />
      <Actors {...props} />
    </Canvas>
  );
}
