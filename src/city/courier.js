const garage = { x: 10, z: 21, radius: 2.6 };
const parking = { x: 3, z: -15, radius: 3.8 };
const market = { x: 9, z: -15, radius: 2.4 };

export const COURIER_OBJECTIVES = {
  pickup: { ...garage, label: 'Ember Garage', instruction: 'Pick up the parcel at Ember Garage.' },
  drive: { ...parking, label: 'Lantern Market parking', instruction: 'Drive to the marked bay and come to a stop.' },
  exit: { ...parking, label: 'Lantern Market parking', instruction: 'Get out in the marked bay.' },
  deliver: { ...market, label: 'Lantern Market', instruction: 'Walk to the stall and hand over the parcel.' },
};

function within(actor, target) {
  return Math.hypot(actor.x - target.x, actor.z - target.z) <= target.radius;
}

export function startCourier(state) {
  state.courier = 'pickup';
  state.notice = '';
}

export function courierAction(state) {
  if (state.driving) return false;
  if (state.courier === 'pickup' && within(state.player, garage)) {
    state.courier = 'drive';
  } else if (state.courier === 'deliver' && within(state.player, market)) {
    state.courier = 'complete';
  } else {
    return false;
  }
  state.notice = '';
  return true;
}

export function updateCourier(state) {
  const { courier, car, driving } = state;
  if (courier === 'drive' || courier === 'exit') {
    const parked = within(car, parking) && Math.abs(car.speed) <= 0.6;
    if (driving) state.courier = parked ? 'exit' : 'drive';
    else if (courier === 'exit' && parked) state.courier = 'deliver';
  }
}

export function courierPrompt(state) {
  const objective = COURIER_OBJECTIVES[state.courier];
  if (!objective) return null;
  const actor = state.driving ? state.car : state.player;
  return {
    distance: Math.round(Math.hypot(actor.x - objective.x, actor.z - objective.z)),
    action: !state.driving && within(actor, objective)
      ? { pickup: 'Pick up parcel', deliver: 'Deliver parcel' }[state.courier]
      : undefined,
  };
}
