import { makeAudioCues, soundtrackLevel } from './audioCues.js';
import { synthesizeEffects, synthesizeScore } from './audioSynthesis.js';
import { clamp } from './timeline.js';

export function createTeaserAudio() {
  const AudioEngine=globalThis.AudioContext || globalThis.webkitAudioContext;
  let context,musicBus,duckBus,effectsBus,master,score,effects,music,playback;
  let muted=false;
  const active=new Set();
  const exports=new Set();

  function initialize() {
    context=new AudioEngine();
    musicBus=context.createGain();
    duckBus=context.createGain();
    effectsBus=context.createGain();
    master=context.createGain();
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-12;
    limiter.knee.value=12;
    limiter.ratio.value=4;
    limiter.attack.value=.004;
    limiter.release.value=.13;
    musicBus.connect(duckBus).connect(limiter);
    effectsBus.gain.value=.68;
    effectsBus.connect(limiter);
    limiter.connect(master).connect(context.destination);
    master.gain.value=muted ? 0 : .91;
    score=synthesizeScore(context);
    effects=synthesizeEffects(context);
  }

  function stop() {
    playback=null;
    music?.stop();
    music=null;
    for(const source of active) source.stop();
    active.clear();
  }

  function play(cut,offset) {
    stop();
    playback={cut,cues:makeAudioCues(cut),index:0,last:offset,offset};
    while(playback.cues[playback.index]?.time<offset) playback.index++;
  }

  function oneShot(cue,{pan,volume}) {
    const source=context.createBufferSource();
    const gain=context.createGain();
    const stereo=context.createStereoPanner?.();
    source.buffer=effects[cue.kind];
    source.playbackRate.value=cue.rate;
    gain.gain.value=cue.level*volume;
    source.connect(gain);
    if(stereo) {
      stereo.pan.value=pan;
      gain.connect(stereo).connect(effectsBus);
    } else {
      gain.connect(effectsBus);
    }
    active.add(source);
    source.onended=()=>{
      active.delete(source);
      source.disconnect();
      gain.disconnect();
      stereo?.disconnect();
    };
    source.start();
  }

  function tick(time,position) {
    if(!playback) return;
    const now=context?.currentTime;
    const {cut,cues,last}=playback;
    const playing=context?.state==='running';
    if(playing && !music) {
      music=context.createBufferSource();
      music.buffer=score;
      music.loop=true;
      music.connect(musicBus);
      const source=music;
      source.onended=()=>source.disconnect();
      musicBus.gain.setValueAtTime(soundtrackLevel(cut,time),now);
      music.start(now,time%score.duration);
    }
    let duck=0;
    for(const cue of cues) {
      const age=time-cue.time;
      if(age>=0 && age<.46) duck=Math.max(duck,cue.duck*Math.exp(-age*7));
    }
    if(playing) {
      musicBus.gain.setTargetAtTime(soundtrackLevel(cut,time),now,.035);
      duckBus.gain.setTargetAtTime(1-duck,now,duck>.05 ? .018 : .1);
    }
    // Use crossed cues rather than exact frame equality. Suppress old SFX after
    // a frame stall, and rebuild the cursor when resuming from the scrubber.
    while(playback.index<cues.length && cues[playback.index].time<=time) {
      const cue=cues[playback.index++];
      if(playing && cue.time>=last && time-cue.time<.24) oneShot(cue,position(cue.x,cue.z));
    }
    playback.last=time;
  }

  return {
    supported:Boolean(AudioEngine),
    async unlock() {
      if(!AudioEngine) return false;
      try {
        if(!context) initialize();
        if(context.state!=='running') await context.resume();
        return context.state==='running';
      } catch {
        return false;
      }
    },
    play, tick, stop,
    mute(value) {
      muted=value;
      if(master) master.gain.setTargetAtTime(value ? 0 : .91,context.currentTime,.025);
    },
    connectRecording(stream) {
      if(!master || context.state!=='running') return ()=>{};
      const destination=context.createMediaStreamDestination();
      const track=destination.stream.getAudioTracks()[0];
      if(!track) return ()=>{};
      master.connect(destination);
      stream.addTrack(track);
      const release=()=>{
        if(!exports.delete(release)) return;
        master.disconnect(destination);
        track.stop();
      };
      exports.add(release);
      return release;
    },
    dispose() {
      stop();
      for(const release of exports) release();
      if(context && context.state!=='closed') void context.close().catch(()=>{});
    },
  };
}
