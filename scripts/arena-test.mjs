import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newBout, stepBout } from '../src/arena/bout.js';
import { newMatch, startRound, stepMatch } from '../src/arena/match.js';

function steps(bout, count, controls = {}) {
  for (let i = 0; i < count; i++) stepBout(bout, { direction: 0, punch: false, guard: false, ...controls });
}

test('arcade strikes resolve once per punch and require range', () => {
  const bout = newBout();
  steps(bout, 1, { punch: true });
  steps(bout, 17);
  assert.equal(bout.rival.health, 100);
  assert.equal(bout.feedback.kind, 'miss');
  const close = newBout();
  close.rival.x = -0.75;
  close.rivalDelay = 90;
  close.clock = 45 * 60 + 20;
  steps(close, 1, { punch: true });
  steps(close, 18);
  assert.equal(close.rival.health, 84);
  assert.equal(close.feedback.kind, 'hit');
  steps(close, 8);
  assert.equal(close.rival.health, 84);
});

test('holding guard reduces a rival hit', () => {
  const bout = newBout();
  bout.rival.x = -0.75;
  bout.rivalDelay = 0;
  steps(bout, 20, { guard: true });
  assert.equal(bout.player.health, 97);
  assert.equal(bout.feedback.kind, 'block');
  assert.equal(bout.feedback.role, 'rival');
});

test('round ends on timeout or knockout, and rematch resets state', () => {
  const timeout = newBout();
  timeout.clock = 1;
  steps(timeout, 2);
  assert.equal(timeout.result, 'Draw');
  assert.equal(timeout.clock, 0);
  const finish = newBout();
  finish.rival.health = 1;
  finish.rival.x = -0.8;
  finish.player.pose = 'punch';
  finish.player.ticks = 1;
  steps(finish, 1);
  assert.equal(finish.result, 'You win');
  assert.equal(finish.rival.pose, 'down');
  assert.equal(newBout().rival.health, 100);
});

test('two round wins clinch the match and round breaks restore health', () => {
  const match = newMatch();
  startRound(match);
  match.bout.rival.health = 0;
  stepMatch(match, {});
  assert.equal(match.phase, 'between');
  stepMatch(match, {});
  assert.equal(match.playerWins, 1);
  startRound(match);
  assert.equal(match.round, 2);
  assert.equal(match.bout.rival.health, 100);
  match.bout.rival.health = 0;
  stepMatch(match, {});
  assert.equal(match.phase, 'complete');
  assert.equal(match.result, 'You win the match');
  assert.equal(newMatch().playerWins, 0);
});

test('three unresolved rounds end in a drawn match', () => {
  const match = newMatch();
  for (let round = 1; round <= 3; round++) {
    startRound(match);
    assert.equal(match.round, round);
    match.bout.clock = 1;
    stepMatch(match, {});
  }
  assert.equal(match.phase, 'complete');
  assert.equal(match.result, 'Match drawn');
});

test('Practice gives a longer wind-up and less damage, and persists into round two', () => {
  const match = newMatch('practice');
  startRound(match);
  match.bout.rival.x = -0.75;
  match.bout.rivalDelay = 0;
  steps(match.bout, 18);
  assert.equal(match.bout.player.health, 100);
  assert.equal(match.bout.rival.pose, 'punch');
  steps(match.bout, 16);
  assert.equal(match.bout.player.health, 91);
  match.bout.rival.health = 0;
  stepMatch(match, {});
  startRound(match);
  assert.equal(match.round, 2);
  assert.equal(match.bout.difficulty, 'practice');
});
