import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceCity, createCityState, interact, nearCar, resetVehicle } from '../src/city/simulation.js';
import { clearPosition } from '../src/city/world.js';
import { gameRoute } from '../src/routes.js';
import { courierPrompt, startCourier } from '../src/city/courier.js';

function hold(state, seconds, ...actions) {
  const held = new Set(actions);
  for (let i = 0; i < seconds * 120; i++) advanceCity(state, held, 1 / 120);
}

test('walk to the car, drive, brake and get out on clear ground', () => {
  const state = createCityState();
  interact(state);
  assert.equal(state.driving, false);
  hold(state, 1.5, 'up');
  assert.ok(nearCar(state));
  assert.ok(state.player.z > state.car.z + 2.3, 'player stops at the rear bumper');
  interact(state);
  assert.equal(state.driving, true);
  hold(state, 2, 'up');
  assert.ok(state.car.z < -7);
  interact(state);
  assert.equal(state.driving, true);
  hold(state, 0.55, 'up', 'right');
  assert.ok(state.car.heading > 0.5);
  hold(state, 1, 'up', 'brake');
  assert.equal(state.car.speed, 0);
  interact(state);
  assert.equal(state.driving, false);
  assert.ok(clearPosition(state.player.x, state.player.z, 0.38));
});

test('collisions hold at the map edge and at buildings, and exit avoids a blocked side', () => {
  const state = createCityState();
  hold(state, 12, 'down');
  assert.ok(state.player.z <= 40.62);
  Object.assign(state.player, { x: 0, z: -22 });
  hold(state, 8, 'right');
  assert.ok(state.player.x > 7 && state.player.x < 8);
  Object.assign(state.car, { x: 0, z: -22, heading: Math.PI / 2 });
  state.driving = true;
  hold(state, 8, 'up');
  assert.equal(state.car.speed, 0);
  assert.ok(state.car.x < 6);
  Object.assign(state.car, { x: 39.9, z: 0, heading: 0 });
  interact(state);
  assert.equal(state.driving, false);
  assert.ok(state.player.x < state.car.x, 'exit uses the side away from the boundary');
});

test('reset recovers a stranded car without leaving the player inside it', () => {
  const state = createCityState();
  Object.assign(state.car, { x: 17, z: 18, speed: 5 });
  Object.assign(state.player, { x: 0, z: 4 });
  resetVehicle(state);
  assert.deepEqual(state.car, { x: 0, z: 4, heading: 0, speed: 0 });
  assert.equal(state.player.z, 10);
  hold(state, 1, 'up');
  interact(state);
  resetVehicle(state);
  assert.equal(state.driving, true);
});

test('a car can drive a full loop around a block and park', () => {
  const state = createCityState();
  hold(state, 1, 'up');
  interact(state);
  assert.equal(state.driving, true);
  const { car } = state;
  const corners = [[0, -34], [34, -34], [34, 0], [0, 0]];
  for (const [x, z] of corners) {
    const distance = () => Math.hypot(x - car.x, z - car.z);
    for (let step = 0; distance() > 2.7 && step < 1200; step++) {
      const target = Math.atan2(x - car.x, car.z - z);
      const change = Math.atan2(Math.sin(target - car.heading), Math.cos(target - car.heading));
      const actions = new Set();
      if (car.speed < 6.4) actions.add('up');
      if (Math.abs(change) > 0.035) actions.add(change > 0 ? 'right' : 'left');
      advanceCity(state, actions, 1 / 120);
    }
    assert.ok(distance() <= 2.7, `could not reach intersection ${x}, ${z}`);
  }
  hold(state, 0.5, 'brake');
  interact(state);
  assert.equal(state.driving, false);
});

test('courier delivery requires a pickup, a parked car and handoff on foot, and can be replayed', () => {
  const state = createCityState();
  startCourier(state);
  assert.equal(state.courier, 'pickup');
  hold(state, 11 / 4.7, 'down');
  hold(state, 10 / 4.7, 'right');
  assert.equal(courierPrompt(state).action, 'Pick up parcel');
  interact(state);
  assert.equal(state.courier, 'drive');
  hold(state, 10 / 4.7, 'left');
  hold(state, 4, 'up');
  interact(state);
  assert.ok(state.driving);
  hold(state, 1.99, 'up');
  hold(state, 1, 'brake');
  assert.equal(state.courier, 'exit');
  interact(state);
  assert.equal(state.courier, 'deliver');
  assert.equal(state.driving, false);
  assert.equal(courierPrompt(state).action, undefined);
  hold(state, 1.55, 'right');
  assert.equal(courierPrompt(state).action, 'Deliver parcel');
  interact(state);
  assert.equal(state.courier, 'complete');
  startCourier(state);
  assert.equal(state.courier, 'pickup');
});

test('platform and game links keep existing runner query entry points', () => {
  assert.equal(gameRoute('/', ''), 'platform');
  assert.equal(gameRoute('/', '?utm_source=test'), 'platform');
  assert.equal(gameRoute('/city/', '?version=v2'), 'city');
  assert.equal(gameRoute('/journey/', ''), 'journey');
  for (const query of ['?version=v2', '?hazards=0', '?fliers=0']) {
    assert.equal(gameRoute('/', query), 'legacy-journey');
  }
});
