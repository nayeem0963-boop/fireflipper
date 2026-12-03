export const WORLD_EDGE = 41;
export const PARKED_CAR = { x: 0, z: 4, heading: 0 };
export const SPAWN = { x: 0, z: 10 };
export const BLOCKS = [-17, 17].flatMap((x) => [-17, 17].map((z) => ({ x, z })));

export const BUILDINGS = BLOCKS.flatMap(({ x, z }, index) => [
  { x: x - 5, z: z - 5, width: 8, depth: 9, height: 8 + index * 1.5, color: '#8e9baa' },
  { x: x + 5, z: z - 5, width: 8, depth: 8, height: 5 + index * 2, color: '#b5b2aa' },
  ...(index === 3 ? [] : [{ x: index === 2 ? x + 2.8 : x, z: z + 5, width: 15, depth: 8, height: 6, color: '#a29ea8' }]),
]);

// The garage opens onto the central road. The roof is above collision height.
export const GARAGE = [
  { x: 12, z: 17, width: 9, depth: 0.6, height: 3.3 },
  { x: 12, z: 25, width: 9, depth: 0.6, height: 3.3 },
  { x: 16.5, z: 21, width: 0.6, depth: 8, height: 3.3 },
];
export const GARAGE_BENCH = { x: 14.9, z: 21, width: 1.32, depth: 2.5, height: 0.93 };

export const COLLIDERS = [
  ...BUILDINGS, ...GARAGE, GARAGE_BENCH,
  ...[-6, 6].map((x) => ({ x, z: -30, width: 1.75, depth: 1.65, height: 7.4 })),
  ...[-16.1, -12.1, -8.1].map((z) => ({ x: 11.2, z, width: 1.4, depth: 2.94, height: 1.14 })),
  ...[-5.9, 5.9].flatMap((x) => [-27, -7, 7, 27].map((z) => (
    { x, z, width: 0.16, depth: 0.16, height: 3.27 }
  ))),
];

export function clearPosition(x, z, radius) {
  if (Math.abs(x) + radius > WORLD_EDGE || Math.abs(z) + radius > WORLD_EDGE) return false;
  return COLLIDERS.every((box) => {
    const dx = Math.max(0, Math.abs(x - box.x) - box.width / 2);
    const dz = Math.max(0, Math.abs(z - box.z) - box.depth / 2);
    return dx * dx + dz * dz >= radius * radius;
  });
}
