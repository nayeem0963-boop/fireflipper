import { useLayoutEffect, useRef } from 'react';
import { Color, Matrix4, Quaternion, Vector3 } from 'three';
import DistrictSign from '../city/DistrictSign.jsx';

const masonry = [];
const bulbs = [];
const box = (position, scale, color) => masonry.push({ position, scale, color });
const glow = (position, scale, color) => bulbs.push({ position, scale, color });

// The road stays flat at fighter height. Behind it, the curb and shop fronts
// step back into a central alley, with a second roofline above the market.
box([0, -0.10, 0], [42, 0.20, 27], '#403947');
box([0, 0.055, -3.39], [28, 0.11, 2.45], '#766071');
box([0, 0.065, -2.17], [28, 0.13, 0.17], '#ab827c');
box([0, 0.06, 4.65], [28, 0.12, 1.2], '#4e4254');
box([0, 0.001, 0], [8.8, 0.004, 2.76], '#5d4d58');

for (const z of [-1.36, 1.36]) {
  box([0, 0.006, z], [8.87, 0.005, 0.027], '#b1856d');
}
for (const x of [-4.43, 4.43]) {
  box([x, 0.007, 0], [0.035, 0.006, 2.75], '#b1856d');
  for (const z of [-0.99, -0.72, -0.45, -0.18, 0.09, 0.36, 0.63, 0.90]) {
    box([x, 0.01, z], [0.26, 0.006, 0.06], '#a67763');
  }
}
for (let i = -9; i <= 9; i++) {
  box([i * 0.78, 0.122, -2.16], [0.025, 0.002, 0.14], '#6f5358');
  box([i * 0.78, 0.111, -2.76], [0.02, 0.002, 1], '#594b60');
  box([i * 0.78, 0.006, 3.12], [0.43, 0.005, 0.045], '#9d765e');
}
for (const z of [-0.76, 0.02, 0.82]) {
  for (let i = -4; i <= 4; i++) {
    box([i * 0.94 + (z > 0 ? 0.19 : 0), 0.005, z], [0.88, 0.002, 0.012], '#534651');
  }
}

for (let i = -5; i <= 5; i++) {
  const height = 4.8 + ((i + 5) * 7 % 5) * 0.66;
  const x = i * 2.9;
  const z = -11 - (i % 2) * 0.82;
  box([x, height / 2, z], [2.77, height, 2.1], i % 2 ? '#3f354d' : '#4b3d53');
  for (const y of [2.1, 3.1, 4.1]) {
    for (const dx of [-0.62, 0.64]) {
      box([x + dx, y, z + 1.06], [0.32, 0.47, 0.023], i % 2 ? '#755364' : '#756576');
    }
  }
}

const shops = [
  { x: -3.70, z: -3.90, wall: '#744258', trim: '#c07862', stripe: '#a05166', shutter: '#554052' },
  { x: 3.78, z: -4.38, wall: '#425367', trim: '#8d797b', stripe: '#3d7a7b', shutter: '#40546a' },
];
for (const { x, z, wall, trim, stripe, shutter } of shops) {
  box([x, 2.85, z - 0.55], [5.28, 5.7, 1.12], wall);
  box([x, 2.82, z + 0.08], [5.38, 0.16, 0.30], trim);
  box([x, 0.29, z + 0.055], [5.3, 0.47, 0.21], trim);
  box([x, 1.24, z + 0.09], [3.45, 2.03, 0.074], '#332b42');
  box([x, 1.24, z + 0.135], [3.22, 1.88, 0.045], shutter);
  for (let i = 0; i < 12; i++) {
    box([x, 0.42 + i * 0.146, z + 0.165], [3.24, 0.024, 0.018], '#322d44');
  }
  for (const side of [-1, 1]) {
    box([x + side * 2.06, 1.43, z + 0.21], [0.16, 2.65, 0.29], trim);
    box([x + side * 1.24, 3.69, z + 0.105], [0.8, 0.98, 0.075], '#392d44');
    box([x + side * 1.24, 3.69, z + 0.15], [0.64, 0.77, 0.036], '#aa6771');
    box([x + side * 1.24, 3.69, z + 0.177], [0.06, 0.77, 0.026], '#514055');
    box([x + side * 1.24, 3.69, z + 0.177], [0.64, 0.06, 0.026], '#514055');
  }
  for (let i = -4; i <= 4; i++) {
    box([x + i * 0.39, 2.48, z + 0.60], [0.388, 0.10, 1.17], i % 2 ? '#d1a47f' : stripe);
    box([x + i * 0.39, 2.42, z + 1.15], [0.388, 0.15, 0.064], i % 2 ? '#d1a47f' : stripe);
  }
}

// The alley, drainage grate, crates, and lamps sit outside the fighting lane.
box([0, 0.06, -6.18], [2.32, 0.12, 7.8], '#54485e');
box([0, 1.55, -8.55], [2.43, 3.1, 0.24], '#594761');
box([0, 1.01, -8.41], [0.87, 1.92, 0.06], '#382e46');
box([0, 2.20, -8.40], [0.96, 0.14, 0.14], '#9e6a6b');
glow([0, 2.17, -8.30], [0.79, 0.065, 0.03], '#ffbe91');

for (const x of [-4.91, 4.91]) {
  box([x, 0.28, -2.68], [0.40, 0.31, 0.34], '#4c3c4c');
  box([x, 1.45, -2.68], [0.09, 2.61, 0.09], '#4c3c4c');
  box([x, 2.77, -2.44], [0.09, 0.10, 0.55], '#715264');
  box([x, 2.74, -2.16], [0.31, 0.15, 0.30], '#715264');
  glow([x, 2.69, -2.14], [0.25, 0.045, 0.26], '#ffd392');
  box([x, 0.015, -1.96], [0.64, 0.022, 0.29], '#544451');
  for (let offset = -2; offset <= 2; offset++) {
    box([x + offset * 0.095, 0.028, -1.96], [0.032, 0.012, 0.23], '#332c41');
  }
}
for (const [x,y,z] of [[-5.40,.34,-3.02],[-4.91,.35,-3.21],[-5.23,.75,-3.03],[5.02,.35,-3.44]]) {
  box([x,y,z],[.56,.44,.47],'#82615e');
  for (const dx of [-.2,.2]) box([x+dx,y,z+.244],[.045,.46,.028],'#a47b67');
}

function StreetBoxes({ parts, emissive = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const position = new Vector3();
    const scale = new Vector3();
    const color = new Color();
    parts.forEach((part, i) => {
      mesh.setMatrixAt(i, matrix.compose(position.fromArray(part.position), rotation, scale.fromArray(part.scale)));
      mesh.setColorAt(i, color.set(part.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts]);

  return (
    <instancedMesh ref={ref} args={[null, null, parts.length]}>
      <boxGeometry />
      {emissive ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial roughness={0.92} />}
    </instancedMesh>
  );
}

export default function StreetStage() {
  return (
    <>
      <color attach="background" args={['#57455e']} />
      <fog attach="fog" args={['#695367', 14, 29]} />
      <hemisphereLight args={['#e9dcff', '#ad7885', 2.05]} />
      <directionalLight position={[4, 6, 6]} color="#ffe0b4" intensity={2.4} />
      <directionalLight position={[3, 4, -6]} color="#99cfff" intensity={2.05} />
      <StreetBoxes parts={masonry} />
      <StreetBoxes parts={bulbs} emissive />
      <DistrictSign label="LANTERN MARKET" width={3.29} height={0.42}
        position={[-3.70, 2.99, -3.62]} color="#55314a" />
      <DistrictSign label="AFTER HOURS" width={3.22} height={0.42}
        position={[3.78, 2.99, -4.10]} color="#33465f" />
    </>
  );
}
