import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import ModelFallback from '../city/ModelFallback.jsx';
import Fighter from './Fighter.jsx';
import StreetStage from './StreetStage.jsx';
import { BOUT_STEP, DIFFICULTIES, FEEDBACK_TICKS } from './bout.js';
import { MAX_ROUNDS, newMatch, startRound, stepMatch } from './match.js';
import { createArenaAudio, readArenaMute, saveArenaMute } from './audio.js';
import './arena.css';

const keys = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyJ: 'punch', KeyK: 'guard',
};

const FIGHTERS = {
  'sports-boy': { label: 'Sports Boy', color: '#3da6a1' },
  aisha: { label: 'Aisha', color: '#6e99d1' },
};

const FEEDBACK = {
  player: { hit: 'Your punch landed', block: 'Basalt blocked', miss: 'Out of range' },
  rival: { hit: 'Basalt landed a punch', block: 'You blocked', miss: 'Basalt missed' },
};

function recentFeedback(match) {
  const { clock, feedback } = match.bout;
  if (!feedback || clock <= feedback.at - FEEDBACK_TICKS) return null;
  return feedback;
}

function statusOf(match) {
  const { player, rival, clock, result: roundResult } = match.bout;
  const feedback = recentFeedback(match);
  return {
    player: player.health, rival: rival.health, seconds: Math.ceil(clock / 60), roundResult,
    round: match.round, phase: match.phase, playerWins: match.playerWins, rivalWins: match.rivalWins,
    matchResult: match.result,
    difficulty: match.bout.difficulty,
    feedback: feedback && FEEDBACK[feedback.role][feedback.kind],
    feedbackKind: feedback?.kind,
    hitStreak: feedback?.role === 'player' ? match.bout.playerHitStreak : 0,
    cue: rival.pose === 'punch' ? 'Basalt is winding up' : rival.pose === 'block' ? 'Basalt is guarding' : '',
  };
}

function MatchLoop({ match, input, sound, onStatus }) {
  const elapsed = useRef(0);
  const last = useRef('');
  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.08);
    const held = input.current;
    const direction = Number(held.has('right')) - Number(held.has('left'));
    while (elapsed.current >= BOUT_STEP) {
      const previous = match.current.bout.feedback;
      stepMatch(match.current, { direction, punch: held.has('punch'), guard: held.has('guard') });
      const feedback = match.current.bout.feedback;
      if (feedback && feedback !== previous) sound.play(feedback.kind);
      elapsed.current -= BOUT_STEP;
    }
    const status = statusOf(match.current);
    const signature = JSON.stringify(status);
    if (last.current !== signature) {
      last.current = signature;
      onStatus(status);
    }
  }, -1);
  return null;
}

function Impact({ match }) {
  const ring = useRef(null);
  const material = useRef(null);
  useFrame(() => {
    const state = match.current;
    const feedback = recentFeedback(state);
    const visible = state.phase === 'round' && feedback && feedback.kind !== 'miss';
    ring.current.visible = Boolean(visible);
    if (!visible) return;
    const progress = (feedback.at - state.bout.clock) / FEEDBACK_TICKS;
    ring.current.position.x = feedback.x;
    ring.current.scale.setScalar(0.52 + progress * 0.7);
    material.current.opacity = 1 - progress;
    material.current.color.set(feedback.kind === 'block' ? '#92e0e1' : '#ffc07e');
  });
  return (
    <mesh ref={ring} visible={false} position={[0, 1.18, 0.48]}>
      <ringGeometry args={[0.23, 0.34, 12]} />
      <meshBasicMaterial ref={material} transparent depthWrite={false} />
    </mesh>
  );
}

function Placeholder({ match, role, color }) {
  const model = useRef(null);
  useFrame(() => {
    const fighter = match.current.bout[role];
    model.current.position.x = fighter.x;
    model.current.rotation.z = fighter.pose === 'down' ? Math.PI / 2 : 0;
  });
  return (
    <group ref={model} position-y={0.85}>
      <mesh>
        <capsuleGeometry args={[0.26, 0.9, 4, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

function Framing() {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.zoom = Math.min(size.width / 11, size.height / 6.3);
    camera.lookAt(0, 1.15, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function Control({ label, shortcut, action, setHeld }) {
  return (
    <button type="button"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setHeld(action, true, event.pointerId);
      }}
      onPointerUp={(event) => setHeld(action, false, event.pointerId)}
      onPointerCancel={(event) => setHeld(action, false, event.pointerId)}
      onLostPointerCapture={(event) => setHeld(action, false, event.pointerId)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        setHeld(action, true, event.key);
      }}
      onKeyUp={(event) => setHeld(action, false, event.key)}
      onBlur={() => {
        setHeld(action, false, 'Enter');
        setHeld(action, false, ' ');
      }}>
      <span>{label}</span>
      <kbd aria-hidden="true">{shortcut}</kbd>
    </button>
  );
}

export default function Arena() {
  const match = useRef(null);
  if (!match.current) match.current = newMatch();
  const input = useRef(new Set());
  const sources = useRef(new Map());
  const [status, setStatus] = useState(() => statusOf(match.current));
  const [playerAsset, setPlayerAsset] = useState('sports-boy');
  const player = FIGHTERS[playerAsset];
  const [muted, setMuted] = useState(readArenaMute);
  const [sound] = useState(() => createArenaAudio(muted));

  function toggleSound() {
    const next = !muted;
    setMuted(next);
    saveArenaMute(next);
    sound.setMuted(next);
    if (!next) sound.enable();
  }

  function setHeld(action, down, key) {
    if (down) sources.current.set(key, action);
    else sources.current.delete(key);
    input.current = new Set(sources.current.values());
  }

  function chooseDifficulty(event) {
    match.current = newMatch(event.target.value);
    setStatus(statusOf(match.current));
  }

  function start() {
    sound.enable();
    if (match.current.phase === 'complete') match.current = newMatch(match.current.bout.difficulty);
    sources.current.clear();
    input.current.clear();
    startRound(match.current);
    setStatus(statusOf(match.current));
  }

  useEffect(() => {
    document.title = 'Lantern Market Arena | Fire Flipper City';
    const down = (event) => {
      if (event.target instanceof HTMLSelectElement || !keys[event.code] || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      setHeld(keys[event.code], true, event.code);
    };
    const up = (event) => setHeld(keys[event.code], false, event.code);
    const clear = () => {
      sources.current.clear();
      input.current.clear();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      sound.close();
    };
  }, [sound]);

  return (
    <main className="arena">
      <Canvas orthographic camera={{ position: [0, 3, 9], near: 0.1, far: 50 }} dpr={[0.8, 1.25]}
        fallback={<p>Lantern Market Arena needs WebGL.</p>}>
        <Framing />
        <StreetStage />
        <Impact match={match} />
        <MatchLoop match={match} input={input} sound={sound} onStatus={setStatus} />
        <ModelFallback key={playerAsset} fallback={(
          <>
            <Placeholder match={match} role="player" color={player.color} />
            <Placeholder match={match} role="rival" color="#b86f58" />
          </>
        )}>
          <Fighter match={match} role="player" asset={playerAsset} facing={Math.PI / 2} />
          <Fighter match={match} role="rival" asset="basalt" facing={-Math.PI / 2} />
        </ModelFallback>
      </Canvas>
      <header className="arena-header">
        <h1>Lantern Market Arena</h1>
        <div className="arena-header-actions">
          <button type="button" aria-pressed={muted} aria-label="Mute arena sound" onClick={toggleSound}>
            {muted ? 'Sound off' : 'Sound on'}
          </button>
          <Link to="/teaser">Cinematic teaser</Link>
          <Link to="/city">Back to City</Link>
        </div>
      </header>
      <div className="arena-score">
        <label>{player.label} · {status.playerWins} {status.playerWins === 1 ? 'win' : 'wins'} <progress max="100" value={status.player} /></label>
        <div className={`arena-clock${status.phase === 'round' && status.seconds <= 10 ? ' arena-clock--urgent' : ''}`}>
          <span>Round {status.round} / {MAX_ROUNDS}</span>
          <span>{DIFFICULTIES[status.difficulty].label}</span>
          <strong aria-label="Seconds remaining">{String(status.seconds).padStart(2, '0')}</strong>
        </div>
        <label>Basalt · {status.rivalWins} {status.rivalWins === 1 ? 'win' : 'wins'} <progress max="100" value={status.rival} /></label>
      </div>
      {status.phase === 'round' && (
        <div className="arena-cue">
          {status.cue && <p className="arena-warning">{status.cue}</p>}
          {status.feedback && <p className={`arena-feedback arena-feedback--${status.feedbackKind}`}>{status.feedback}{status.hitStreak > 1 && <strong className="arena-streak"> ×{status.hitStreak}</strong>}</p>}
        </div>
      )}
      {status.phase !== 'round' && (
        <section className={`arena-card arena-card--${status.phase}`} aria-labelledby="arena-card-title">
          <div className="arena-card-summary" aria-live="polite">
            <p className="arena-card-kicker">{status.phase === 'ready' ? 'Match setup' : status.phase === 'complete' ? 'Match result' : `Round ${status.round} result`}</p>
          <h2 id="arena-card-title">{status.matchResult || status.roundResult || `${player.label} vs Basalt`}</h2>
          <p>{status.phase === 'ready'
            ? 'Win two rounds, or lead after three.'
            : `Match score: ${status.playerWins}–${status.rivalWins}`}</p>
          </div>
          {status.phase === 'ready' && (
            <>
              <div className="arena-options">
                <label className="arena-difficulty">
                  Fighter
                  <select aria-label="Fighter" value={playerAsset} onChange={(event) => setPlayerAsset(event.target.value)}>
                    {Object.entries(FIGHTERS).map(([id, fighter]) => (
                      <option key={id} value={id}>{fighter.label}</option>
                    ))}
                  </select>
                </label>
                <label className="arena-difficulty">
                  Difficulty
                  <select value={status.difficulty} onChange={chooseDifficulty}>
                    <option value="standard">Standard</option>
                    <option value="practice">Practice</option>
                  </select>
                </label>
              </div>
              {status.difficulty === 'practice' && (
                <p className="arena-practice-note">Basalt punches more slowly, hits lighter, and leaves his guard open.</p>
              )}
            </>
          )}
          <button type="button" onClick={start}>
            {status.phase === 'complete' ? 'Rematch' : status.phase === 'between' ? 'Next round' : 'Start match'}
          </button>
        </section>
      )}
      {status.phase === 'round' && (
        <footer className="arena-controls" aria-label="Fight controls">
          <div className="arena-control-group" role="group" aria-label="Movement">
            <Control label="Left" shortcut="A / ←" action="left" setHeld={setHeld} />
            <Control label="Right" shortcut="D / →" action="right" setHeld={setHeld} />
          </div>
          <div className="arena-control-group arena-control-group--actions" role="group" aria-label="Combat">
            <Control label="Punch" shortcut="J" action="punch" setHeld={setHeld} />
            <Control label="Guard" shortcut="K" action="guard" setHeld={setHeld} />
          </div>
        </footer>
      )}
    </main>
  );
}
