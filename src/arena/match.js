import { newBout, stepBout } from './bout.js';

export const MAX_ROUNDS = 3;

export function newMatch(difficulty = 'standard') {
  return { round: 1, playerWins: 0, rivalWins: 0, phase: 'ready', bout: newBout(difficulty), result: null };
}

export function startRound(match) {
  if (match.phase === 'between') {
    match.round++;
    match.bout = newBout(match.bout.difficulty);
  } else if (match.phase !== 'ready') {
    return;
  }
  match.phase = 'round';
}

export function stepMatch(match, controls) {
  if (match.phase !== 'round') return;
  stepBout(match.bout, controls);
  if (!match.bout.result) return;

  if (match.bout.result === 'You win') match.playerWins++;
  if (match.bout.result === 'Basalt wins') match.rivalWins++;
  if (match.playerWins === 2 || match.rivalWins === 2 || match.round === MAX_ROUNDS) {
    match.phase = 'complete';
    match.result = match.playerWins === match.rivalWins ? 'Match drawn'
      : match.playerWins > match.rivalWins ? 'You win the match' : 'Basalt wins the match';
  } else {
    match.phase = 'between';
  }
}
