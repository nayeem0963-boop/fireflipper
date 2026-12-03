import { courierAction, updateCourier } from './courier.js';
import { clearPosition, PARKED_CAR, SPAWN } from './world.js';

const WALK_RADIUS = 0.38;
const ENTER_DISTANCE = 3.3;
const BODY_RADIUS = 0.98;
const BODY_OFFSETS = [-1.05, 0, 1.05];

export function createCityState() {
  return {
    player: { ...SPAWN, heading: 0 },
    car: { ...PARKED_CAR, speed: 0 },
    driving: false,
    courier: 'idle',
    notice: '',
  };
}

function clearOfCar(x, z, car) {
  return BODY_OFFSETS.every((offset) => Math.hypot(
    x - car.x - Math.sin(car.heading) * offset,
    z - car.z + Math.cos(car.heading) * offset,
  ) >= BODY_RADIUS + WALK_RADIUS);
}

function canWalk(x, z, car) {
  return clearPosition(x, z, WALK_RADIUS) && clearOfCar(x, z, car);
}

function canDrive(x, z, heading) {
  return BODY_OFFSETS.every((offset) => clearPosition(
    x + Math.sin(heading) * offset,
    z - Math.cos(heading) * offset,
    BODY_RADIUS,
  ));
}

export function nearCar({ car, player }) {
  return Math.hypot(car.x - player.x, car.z - player.z) <= ENTER_DISTANCE;
}

export function interact(state) {
  if (courierAction(state)) return;
  const { player, car } = state;
  state.notice = '';
  if (!state.driving) {
    if (nearCar(state)) state.driving = true;
    else state.notice = 'Walk closer to the orange car.';
    return;
  }

  if (Math.abs(car.speed) > 0.6) {
    state.notice = 'Brake to a stop before getting out.';
    return;
  }

  const sin = Math.sin(car.heading);
  const cos = Math.cos(car.heading);
  const exits = [[1.85, 0], [-1.85, 0], [0, -2.6], [0, 2.6]];
  for (const [side, forward] of exits) {
    const x = car.x + side * cos + forward * sin;
    const z = car.z + side * sin - forward * cos;
    if (!canWalk(x, z, car)) continue;
    Object.assign(player, { x, z, heading: car.heading });
    car.speed = 0;
    state.driving = false;
    updateCourier(state);
    return;
  }
  state.notice = 'No room to get out here. Move the car or reset.';
}

export function resetVehicle(state) {
  Object.assign(state.car, PARKED_CAR, { speed: 0 });
  if (!state.driving && !canWalk(state.player.x, state.player.z, state.car)) {
    Object.assign(state.player, SPAWN, { heading: 0 });
  }
  updateCourier(state);
  state.notice = 'Car reset to the starting point.';
}

export function advanceCity(state, actions, dt) {
  const forward = Number(actions.has('up')) - Number(actions.has('down'));
  const sideways = Number(actions.has('right')) - Number(actions.has('left'));
  const { player, car } = state;

  if (!state.driving) {
    if (!forward && !sideways) return;
    const step = 4.7 * dt / Math.hypot(forward, sideways);
    const x = player.x + sideways * step;
    const z = player.z - forward * step;
    if (canWalk(x, player.z, car)) player.x = x;
    if (canWalk(player.x, z, car)) player.z = z;
    player.heading = Math.atan2(sideways, forward);
    return;
  }

  const braking = actions.has('brake');
  const drag = braking ? 21 : forward ? 0 : 4.5;
  car.speed = Math.sign(car.speed) * Math.max(0, Math.abs(car.speed) - drag * dt);
  if (!braking) car.speed = Math.max(-5, Math.min(13, car.speed + forward * 8 * dt));
  const grip = Math.min(Math.abs(car.speed) / 3, 1);
  const heading = car.heading + sideways * dt * 1.65 * grip * Math.sign(car.speed);
  const x = car.x + Math.sin(heading) * car.speed * dt;
  const z = car.z - Math.cos(heading) * car.speed * dt;
  if (canDrive(x, z, heading)) Object.assign(car, { x, z, heading });
  else car.speed = 0;
  updateCourier(state);
}
