const MUTE_KEY = 'fireflipper:arena-muted';
const sounds = {
  hit: { wave: 'triangle', from: 160, to: 58, duration: 0.14, volume: 0.32 },
  block: { wave: 'square', from: 430, to: 225, duration: 0.09, volume: 0.09 },
  miss: { wave: 'sine', from: 310, to: 115, duration: 0.12, volume: 0.13 },
};

export function readArenaMute() {
  try { return localStorage.getItem(MUTE_KEY) === 'true'; }
  catch { return false; }
}

export function saveArenaMute(muted) {
  try { localStorage.setItem(MUTE_KEY, String(muted)); }
  catch { /* Audio still works if storage is unavailable. */ }
}

export function createArenaAudio(muted) {
  let context;
  let master;

  return {
    enable() {
      if (muted) return;
      if (!context) {
        const Audio = window.AudioContext ?? window.webkitAudioContext;
        if (!Audio) return;
        try {
          context = new Audio();
          master = context.createGain();
          master.connect(context.destination);
        } catch {
          return;
        }
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    },
    setMuted(next) {
      muted = next;
      if (master) master.gain.value = muted ? 0 : 1;
    },
    play(kind) {
      if (muted || context?.state !== 'running' || !master) return;
      const sound = sounds[kind];
      const start = context.currentTime;
      const end = start + sound.duration;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = sound.wave;
      oscillator.frequency.setValueAtTime(sound.from, start);
      oscillator.frequency.exponentialRampToValueAtTime(sound.to, end);
      envelope.gain.setValueAtTime(0.001, start);
      envelope.gain.exponentialRampToValueAtTime(sound.volume, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.001, end);
      oscillator.connect(envelope).connect(master);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(end);
    },
    close() {
      context?.close().catch(() => {});
      context = undefined;
      master = undefined;
    },
  };
}
