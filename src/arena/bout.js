const LIMIT = 4;
const GAP = 0.8;
const REACH = 1.45;
const TICKS_PER_SECOND = 60;
const WINDUP = 17;
const RECOVERY = 25;
const HIT_STUN = 18;

export const BOUT_STEP = 1 / TICKS_PER_SECOND;

export function newBout() {
  return {
    player: { x: -2, health: 100, pose: 'idle', ticks: 0 },
    rival: { x: 2, health: 100, pose: 'idle', ticks: 0 },
    clock: 45 * TICKS_PER_SECOND,
    rivalDelay: 20,
    result: null,
  };
}

function strike(attacker, target) {
  if (Math.abs(attacker.x - target.x) > REACH) return;
  const guarded = target.pose === 'block';
  target.health = Math.max(0, target.health - (guarded ? 3 : 16));
  if (!guarded || !target.health) {
    target.pose = target.health ? 'hit' : 'down';
    target.ticks = HIT_STUN;
  }
}

function resolveAction(fighter, other) {
  if (!fighter.ticks) return;
  fighter.ticks--;
  if (fighter.ticks) return;
  if (fighter.pose === 'punch') {
    strike(fighter, other);
    fighter.pose = 'recover';
    fighter.ticks = RECOVERY;
  } else if (fighter.pose !== 'down') {
    fighter.pose = 'idle';
  }
}

function updateFighter(fighter, x, punch, guard) {
  if (fighter.ticks) return;
  if (guard) {
    fighter.pose = 'block';
    return;
  }
  if (punch) {
    fighter.pose = 'punch';
    fighter.ticks = WINDUP;
    return;
  }
  fighter.pose = x === fighter.x ? 'idle' : 'step';
  fighter.x = x;
}

export function stepBout(bout, { direction, punch, guard }) {
  if (bout.result) return;
  const { player, rival } = bout;
  resolveAction(player, rival);
  if (rival.health) resolveAction(rival, player);

  bout.clock--;
  if (!player.health || !rival.health || !bout.clock) {
    bout.result = player.health === rival.health ? 'Draw' : player.health > rival.health ? 'You win' : 'Basalt wins';
    return;
  }

  const nextPlayer = Math.max(-LIMIT, Math.min(rival.x - GAP, player.x + direction * 0.052));
  updateFighter(player, nextPlayer, punch, guard);

  const distance = rival.x - player.x;
  bout.rivalDelay = Math.max(0, bout.rivalDelay - 1);
  const rivalPunch = !rival.ticks && distance <= 1.30 && !bout.rivalDelay;
  const rivalGuard = !rivalPunch && distance <= 1.55 && player.pose === 'punch' && bout.clock % 110 < 43;
  const nextRival = Math.min(LIMIT, Math.max(player.x + 1.16, rival.x - (distance > 1.26 ? 0.034 : 0)));
  updateFighter(rival, nextRival, rivalPunch, rivalGuard);
  if (rivalPunch) bout.rivalDelay = 76;
}
