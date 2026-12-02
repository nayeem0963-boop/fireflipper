import { useEffect, useRef, useState } from 'react';
import CityScene from './CityScene.jsx';
import { createCityState, interact, resetVehicle } from './simulation.js';
import './city.css';

const KEY_ACTIONS = new Map([
  ['KeyW', 'up'], ['ArrowUp', 'up'], ['KeyS', 'down'], ['ArrowDown', 'down'],
  ['KeyA', 'left'], ['ArrowLeft', 'left'], ['KeyD', 'right'], ['ArrowRight', 'right'],
  ['Space', 'brake'],
]);

function updateInput(input, source, action) {
  if (action) input.sources.set(source, action);
  else input.sources.delete(source);
  input.actions = new Set(input.sources.values());
}

function clearInput(input) {
  input.sources.clear();
  input.actions.clear();
}

function changeMode(state, input) {
  const wasDriving = state.driving;
  interact(state);
  if (wasDriving !== state.driving) clearInput(input);
}

function HoldButton({ input, action, label, children }) {
  const release = (event) => updateInput(input.current, event.pointerId);
  return (
    <button type="button" aria-label={label}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        updateInput(input.current, event.pointerId, action);
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      {children}
    </button>
  );
}

export default function CityGame() {
  const simulation = useRef(null);
  if (!simulation.current) simulation.current = createCityState();
  const input = useRef({ sources: new Map(), actions: new Set() });
  const [status, setStatus] = useState({ driving: false, near: false, speed: 0, notice: '' });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Fire Flipper City';
    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const action = KEY_ACTIONS.get(event.code);
      const onButton = event.target instanceof HTMLElement && event.target.closest('button, a');
      if (action && !(action === 'brake' && onButton)) {
        event.preventDefault();
        updateInput(input.current, event.code, action);
      } else if (!event.repeat && event.code === 'KeyE') {
        changeMode(simulation.current, input.current);
      } else if (!event.repeat && event.code === 'KeyR') {
        resetVehicle(simulation.current);
      }
    };
    const onKeyUp = (event) => updateInput(input.current, event.code);
    const clear = () => clearInput(input.current);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      clear();
      document.title = previousTitle;
    };
  }, []);

  return (
    <main className="city">
      <CityScene simulation={simulation} input={input} onStatus={setStatus} />
      <header className="city-header">
        <h1>Fire Flipper City</h1>
        <a href="/">Journey runner</a>
      </header>
      <aside className="city-instructions" aria-label="Controls">
        <p className="city-keyboard">WASD / arrows to move · E to enter or exit · Space to brake · R to reset</p>
        <p className="city-touch">{status.driving
          ? 'Hold Drive. Steer with arrows. Hold Brake to stop.'
          : 'Hold the arrows to walk. Tap Enter car when close.'}</p>
        <p className="city-status">
          {status.driving ? `Driving · ${status.speed} km/h` : 'On foot'}
        </p>
        <p role="status">{status.notice || (status.driving ? 'Stop to get out.' :
          status.near ? 'Enter the car.' : 'Walk to the orange car.')}</p>
      </aside>
      <div className="city-controls">
        <div className={status.driving ? 'city-steering' : 'city-dpad'} aria-label={status.driving ? 'Steering' : 'Walk controls'}>
          {!status.driving && <HoldButton input={input} action="up" label="Forward">↑</HoldButton>}
          <HoldButton input={input} action="left" label="Left">←</HoldButton>
          {!status.driving && <HoldButton input={input} action="down" label="Back">↓</HoldButton>}
          <HoldButton input={input} action="right" label="Right">→</HoldButton>
        </div>
        <div className={status.driving ? 'city-actions city-actions--driving' : 'city-actions'}>
          {status.driving && <div className="city-pedals" aria-label="Pedals">
            <HoldButton input={input} action="up" label="Drive">Drive</HoldButton>
            <HoldButton input={input} action="down" label="Reverse">Reverse</HoldButton>
          </div>}
          {status.driving && <HoldButton input={input} action="brake" label="Brake">Brake</HoldButton>}
          <button type="button" onClick={() => changeMode(simulation.current, input.current)}>
            {status.driving ? 'Exit car' : 'Enter car'}
          </button>
          <button type="button" onClick={() => resetVehicle(simulation.current)}>Reset car</button>
        </div>
      </div>
    </main>
  );
}
