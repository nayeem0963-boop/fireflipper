import { useLayoutEffect, useRef } from 'react';
import { Color, Matrix4, Vector3, Quaternion } from 'three';
import { BLOCKS, BUILDINGS, GARAGE, GARAGE_BENCH } from './world.js';
import { COURIER_OBJECTIVES } from './courier.js';
import DistrictSign from './DistrictSign.jsx';

// The district is built from colored instances. Roads and facades share a draw call.
const boxes = [];
function box(x, y, z, width, height, depth, color) {
  boxes.push([x, y, z, width, height, depth, color]);
}

box(0, -0.15, 0, 82, 0.3, 82, '#393242');
for (const { x, z } of BLOCKS) {
  box(x, 0.055, z, 23, 0.11, 23, '#a47f6e');
}
for (const [index, building] of BUILDINGS.entries()) {
  const { x, z, width, depth, height } = building;
  const walls = ['#ac6d63', '#c98c60', '#9e7779', '#a68c81'];
  box(x, height / 2, z, width, height, depth, walls[index % walls.length]);
  box(x, height + 0.19, z, width + 0.28, 0.38, depth + 0.28, '#74434a');
  box(x, 0.32, z, width + 0.04, 0.54, depth + 0.04, '#784e49');
  for (let floor = 2.4; floor < height - 0.6; floor += 2.1) {
    for (const side of [-1, 1]) {
      for (const offset of [-0.26, 0, 0.26]) {
        const shade = (floor > 4 && index % 2) || offset === 0 ? '#f4bf78' : '#6d5365';
        box(x + side * width / 2, floor, z + offset * depth, 0.06, 0.76, 0.83, shade);
        box(x + offset * width, floor, z + side * depth / 2, 0.83, 0.76, 0.06, shade);
      }
    }
  }
}

for (const { x, z, width, depth, height } of GARAGE) {
  box(x, height / 2, z, width, height, depth, '#467773');
}
box(12, 3.4, 21, 9.7, 0.3, 8.6, '#346664');
box(7.1, 3.44, 21, 0.16, 0.36, 7.4, '#edb15c');
// A pickup bench sits against the garage's back wall and leaves the approach open.
const bench = GARAGE_BENCH;
box(bench.x, bench.height - 0.075, bench.z, bench.width, 0.15, bench.depth, '#875640');
for (const z of [bench.z - 1, bench.z + 1]) box(bench.x, 0.49, z, 1.06, 0.72, 0.18, '#583d3c');
box(10.35, 0.12, 21, 1.35, 0.03, 1.35, '#f4bd70');
box(10.35, 0.14, 21, 1.16, 0.02, 1.16, '#685b53');

for (const road of [-34, 0, 34]) {
  for (const mark of [-26, -21, -10, 10, 21, 26]) {
    box(road, 0.012, mark, 0.11, 0.02, 1.9, '#d9a36c');
    box(mark, 0.012, road, 1.9, 0.02, 0.11, '#d9a36c');
  }
}
for (const z of [-34, 0, 34]) {
  for (const x of [-34, 0, 34]) {
    for (const stripe of [-1.8, -0.9, 0, 0.9, 1.8]) {
      box(x + stripe, 0.014, z + 4.4, 0.47, 0.02, 1.1, '#ddc2a6');
    }
  }
}

for (const edge of [-41, 41]) {
  box(edge, 0.24, 0, 0.35, 0.48, 82, '#88616e');
  box(0, 0.24, edge, 82, 0.48, 0.35, '#88616e');
}

for (const x of [-5.9, 5.9]) {
  for (const z of [-27, -7, 7, 27]) {
    box(x, 1.55, z, 0.12, 3, 0.12, '#513e54');
    box(x, 3.05, z, 0.39, 0.34, 0.39, '#ffcd86');
    box(x, 3.27, z, 0.49, 0.12, 0.49, '#513e54');
  }
}

// Lantern Market faces the central road. The walkway between the stalls stays clear.
for (const [index, z] of [-16.1, -12.1, -8.1].entries()) {
  const x = 11.2;
  const awning = ['#cb596b', '#dba95f', '#5d9c8d'][index];
  box(x, 0.59, z, 1.05, 0.92, 2.8, '#895e4d');
  box(x - 0.17, 1.07, z, 1.4, 0.14, 2.94, '#d7a979');
  for (const offset of [-0.73, 0, 0.73]) {
    box(x - 0.15, 1.16, z + offset, 0.54, 0.14, 0.5, '#7c483d');
    box(x - 0.15, 1.28, z + offset, 0.41, 0.1, 0.39, ['#ef9c57', '#b5af60', '#c9605f'][index]);
  }
  for (let stripe = -2; stripe <= 2; stripe++) {
    box(x, 2.52, z + stripe * 0.56, 2.65, 0.19, 0.57, stripe % 2 === 0 ? awning : '#eed5a1');
  }
  for (const end of [-1.22, 1.22]) {
    box(x - 0.48, 1.35, z + end, 0.09, 2.58, 0.09, '#654047');
  }
}
for (const z of [-18.65, -11.35]) {
  box(2.2, 0.015, z, 6.4, 0.02, 0.11, '#eddbad');
}
box(5.36, 0.015, -15, 0.11, 0.02, 7.4, '#eddbad');

// The Beacon Gate silhouettes the northern road and points toward the Celestial City.
for (const x of [-6, 6]) {
  box(x, 3.7, -30, 1.75, 7.4, 1.65, '#a56059');
  box(x, 7.25, -30, 2.15, 0.35, 2.04, '#edb069');
}
box(0, 7, -30, 12, 0.62, 1.84, '#ab6d60');
box(0, 7.42, -30, 11.4, 0.25, 1.97, '#ecb97a');

function Architecture() {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    const color = new Color();
    boxes.forEach(([x, y, z, w, h, d, shade], index) => {
      mesh.current.setMatrixAt(index, matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d)));
      mesh.current.setColorAt(index, color.set(shade));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={mesh} args={[null, null, boxes.length]}>
      <boxGeometry />
      <meshStandardMaterial roughness={0.86} />
    </instancedMesh>
  );
}

function Parcel({ stage }) {
  const { x, z } = COURIER_OBJECTIVES.pickup;
  return (
    <group position={[x + 0.35, 0.17, z]} visible={stage === 'pickup' || stage === 'idle'}>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[0.65, 0.48, 0.55]} />
        <meshStandardMaterial color="#bd7542" roughness={0.94} />
      </mesh>
      <mesh position={[0, 0.484, 0]}>
        <boxGeometry args={[0.13, 0.01, 0.551]} />
        <meshStandardMaterial color="#f5d29a" />
      </mesh>
      <mesh position={[0, 0.24, 0.276]}>
        <boxGeometry args={[0.13, 0.48, 0.01]} />
        <meshStandardMaterial color="#f5d29a" />
      </mesh>
    </group>
  );
}

export function District({ stage }) {
  return (
    <>
      <Architecture />
      <DistrictSign label="EMBER GARAGE" width={6.2} height={0.65}
        position={[7, 3.62, 21]} rotation={[0, -Math.PI / 2, 0]} color="#25494d" />
      <DistrictSign label="LANTERN MARKET" width={3.4} height={0.49}
        position={[9.83, 2.69, -16.1]} rotation={[0, -Math.PI / 2, 0]} color="#793d54" />
      <DistrictSign label="P" width={1.2} height={1.2}
        position={[3.5, 0.026, -15]} rotation={[-Math.PI / 2, 0, 0]} color="#584352" />
      <DistrictSign label="BEACON GATE" width={5.7} height={0.55}
        position={[0, 7.05, -29.05]} rotation={[0, 0, 0]} color="#79454d" />
      <DistrictSign label="ARENA" width={1.75} height={0.42}
        position={[10.48, 2.09, -14.67]} rotation={[0, -Math.PI / 2, 0]} color="#793d54" />
      <Parcel stage={stage} />
      <mesh position={[0, 8.65, -30]} rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[1.3]} />
        <meshStandardMaterial color="#ffc478" emissive="#c85e2b" emissiveIntensity={0.65} />
      </mesh>
      {[-32, 0, 33].map((x, i) => (
        <mesh key={x} position={[x, -1.3, -63]} rotation={[0, i * 1.2, 0]}>
          <coneGeometry args={[24, 34 + i * 5, 5]} />
          <meshStandardMaterial color={['#b46760', '#955361', '#ad675f'][i]} />
        </mesh>
      ))}
    </>
  );
}

export function ObjectiveBeacon({ stage }) {
  const objective = COURIER_OBJECTIVES[stage];
  return (
    <group visible={!!objective} position={objective ? [objective.x, 0.13, objective.z] : [0, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.95, 1.14, 24]} />
        <meshBasicMaterial color="#ffe19c" />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.33, 0.93, 3.1, 18, 1, true]} />
        <meshBasicMaterial color="#fabe60" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh position={[0, 3.35, 0]}>
        <octahedronGeometry args={[0.39]} />
        <meshBasicMaterial color="#fff0c4" />
      </mesh>
    </group>
  );
}
