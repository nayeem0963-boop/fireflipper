import { useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const radius = 0.32;
const width = 0.79;
const modelPath = (name) => `${import.meta.env.BASE_URL}models/${name}.glb`;
const wheelPositions = [-1, 1].flatMap((side) => [-1.25, 1.26].map((z) => ({ side, z })));

export default function Hatchback({ motion }) {
  const [{ scene: body }, { scene: wheel }] = useLoader(GLTFLoader, [
    modelPath('hatchback'), modelPath('wheel'),
  ]);
  const bodyMesh = body.children[0];
  const wheelMesh = wheel.children[0];
  const hubs = useRef([]);
  const axles = useRef([]);
  const steering = useRef(0);

  useFrame((_, delta) => {
    const { travel, turn } = motion.current;
    steering.current += (-turn * 0.43 - steering.current) * (1 - Math.exp(-14 * delta));
    for (const [index, { z }] of wheelPositions.entries()) {
      if (z < 0) hubs.current[index].rotation.y = steering.current;
      axles.current[index].rotation.x = -travel / radius;
    }
  });

  return (
    <>
      <mesh geometry={bodyMesh.geometry} material={bodyMesh.material}
        position={[0, 0.75, 0]} rotation-y={-Math.PI / 2} scale={3.8} dispose={null} />
      {wheelPositions.map(({ side, z }, index) => (
        <group key={`${side},${z}`} position={[side * width, radius, z]}
          ref={(node) => { hubs.current[index] = node; }}>
          <group ref={(node) => { axles.current[index] = node; }}>
            <mesh geometry={wheelMesh.geometry} material={wheelMesh.material}
              rotation-y={side * Math.PI / 2} scale={radius / 0.48} dispose={null} />
          </group>
        </group>
      ))}
    </>
  );
}
