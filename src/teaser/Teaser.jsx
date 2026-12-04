import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { createShowcase } from './showcase.js';
import { createTeaserAudio } from './audio.js';
import { clamp, createCut, DURATIONS, sampleCut } from './timeline.js';
import { downloadRecording, primeCapture, recorderType, recordingSink } from './capture.js';
import './teaser.css';

const initialSettings={duration:60,format:'landscape',resolution:1080};
const verticalPreset={duration:30,format:'portrait',resolution:720};

function clock(seconds) {
  const whole=Math.floor(seconds);
  return [Math.floor(whole/60),whole%60].map((part)=>String(part).padStart(2,'0')).join(':');
}

function releaseCapture(capture) {
  capture.releasePreview?.();
  capture.releaseAudio?.();
  capture.stream.getTracks().forEach((track)=>track.stop());
}

export default function Teaser() {
  const canvas=useRef(null);
  const session=useRef(null);
  const [settings,setSettings]=useState(initialSettings);
  const [ready,setReady]=useState(false);
  const [phase,setPhase]=useState('idle');
  const [time,setTime]=useState(0);
  const [error,setError]=useState('');
  const [muted,setMuted]=useState(false);
  const [audioAvailable,setAudioAvailable]=useState(true);
  const type=recorderType(audioAvailable && !muted);

  useEffect(()=>{
    let live=true;
    const previousTitle=document.title;
    document.title='Fireflipper | Street Fight Showcase';
    let showcase;
    const audio=createTeaserAudio();
    setAudioAvailable(audio.supported);
    function visible() {
      const active=session.current;
      if(document.hidden && active?.capture) {
        active.capture.fail(new Error('Capture stopped because the showcase tab was hidden.'));
      }
    }
    document.addEventListener('visibilitychange',visible);
    try {
      showcase=createShowcase(canvas.current);
      showcase.resize(initialSettings.format,initialSettings.resolution);
      const active={showcase,audio,frame:0,time:0,phase:'idle',capture:null,recordAttempt:null};
      session.current=active;
      showcase.ready.then(()=>{
        if(!live) return;
        showcase.render(0);
        setReady(true);
      }).catch((issue)=>{
        if(live) setError(`Could not load the fighters. ${issue.message}`);
      });
    } catch(issue) {
      setError(`Could not start the showcase. ${issue.message}`);
    }
    return ()=>{
      live=false;
      document.title=previousTitle;
      document.removeEventListener('visibilitychange',visible);
      const active=session.current;
      session.current=null;
      if(active) {
        cancelAnimationFrame(active.frame);
        const capture=active.capture;
        if(capture) {
          capture.cancelled=true;
          if(capture.recorder.state!=='inactive') capture.recorder.stop();
          releaseCapture(capture);
          void capture.sink.dispose();
        }
      }
      audio.dispose();
      showcase?.dispose();
    };
  },[]);

  function changePhase(active,next) {
    active.phase=next;
    setPhase(next);
  }

  function seek(active,next) {
    active.audio.stop();
    active.time=next;
    active.showcase.render(next);
    setTime(next);
  }

  function startPlayback(active,length,record=false) {
    cancelAnimationFrame(active.frame);
    const offset=active.time;
    active.audio.play(createCut(length),offset);
    let start;
    let lastReport=-1;
    function frame(now) {
      if(start===undefined) start=now;
      active.time=Math.min(offset+(now-start)/1000,length);
      active.showcase.render(active.time);
      active.audio.tick(active.time,active.showcase.audioPosition);
      if(active.time-lastReport>=(record ? .25 : .08) || active.time===length) {
        lastReport=active.time;
        setTime(active.time);
      }
      if(active.time<length) {
        active.frame=requestAnimationFrame(frame);
      } else if(record) {
        active.audio.stop();
        active.frame=requestAnimationFrame(()=>{
          if(active.capture?.recorder.state==='recording') active.capture.recorder.stop();
        });
      } else {
        active.audio.stop();
        changePhase(active,'idle');
      }
    }
    if(!record) changePhase(active,'playing');
    active.frame=requestAnimationFrame(frame);
  }

  function togglePlayback() {
    const active=session.current;
    if(!ready || !active) return;
    if(active.phase==='playing') {
      cancelAnimationFrame(active.frame);
      active.audio.stop();
      setTime(active.time);
      changePhase(active,'paused');
    } else {
      if(!muted) void active.audio.unlock();
      if(active.time>=settings.duration) seek(active,0);
      startPlayback(active,settings.duration);
    }
  }

  function scrub(next) {
    const active=session.current;
    if(!ready || !active) return;
    cancelAnimationFrame(active.frame);
    changePhase(active,'paused');
    seek(active,clamp(next,0,settings.duration));
  }

  function restart() {
    const active=session.current;
    if(!ready || !active) return;
    if(!muted) void active.audio.unlock();
    seek(active,0);
    startPlayback(active,settings.duration);
  }

  function configure(changes) {
    const active=session.current;
    if(!ready || !active) return;
    const next={...settings,...changes};
    cancelAnimationFrame(active.frame);
    changePhase(active,'paused');
    if(next.duration!==settings.duration) active.showcase.setDuration(next.duration);
    if(next.format!==settings.format || next.resolution!==settings.resolution) {
      active.showcase.resize(next.format,next.resolution);
    }
    setSettings(next);
    seek(active,next.duration===settings.duration ? active.time : active.time/settings.duration*next.duration);
  }

  function toggleMute() {
    const active=session.current;
    if(!active) return;
    active.audio.mute(!muted);
    setMuted(!muted);
    if(muted) void active.audio.unlock();
  }

  function cancelRecording() {
    const active=session.current;
    if(!active || active.phase!=='recording') return;
    if(active.capture) {
      active.capture.fail();
    } else {
      active.recordAttempt=null;
      changePhase(active,'idle');
    }
  }

  async function record() {
    const active=session.current;
    if(!ready || !active || !type || active.phase==='recording') return;
    cancelAnimationFrame(active.frame);
    setError('');
    changePhase(active,'recording');
    seek(active,0);
    const attempt={};
    active.recordAttempt=attempt;
    let sink;
    let stream;
    let capture;
    let releaseAudio;
    try {
      let withAudio;
      [sink,withAudio]=await Promise.all([recordingSink(),muted ? false : active.audio.unlock()]);
      if(session.current!==active || active.recordAttempt!==attempt) {
        await sink.dispose();
        return;
      }
      if(document.hidden) throw new Error('Keep the showcase tab visible while recording.');
      stream=canvas.current.captureStream(60);
      if(withAudio) releaseAudio=active.audio.connectRecording(stream);
      const hasAudio=stream.getAudioTracks().length>0;
      const recorder=new MediaRecorder(stream,{
        mimeType:recorderType(hasAudio),
        ...(hasAudio ? {audioBitsPerSecond:160_000} : {}),
        videoBitsPerSecond:settings.resolution===720 ? 5_200_000 : 5_600_000,
      });
      capture={
        recorder,stream,sink,releaseAudio,cancelled:false,
        fail(issue) {
          if(capture.cancelled) return;
          capture.cancelled=true;
          cancelAnimationFrame(active.frame);
          active.audio.stop();
          if(issue) setError(issue.message);
          if(recorder.state!=='inactive') recorder.stop();
        },
      };
      active.capture=capture;
      recorder.ondataavailable=(event)=>sink.append(event.data,capture.fail);
      recorder.onerror=({error})=>capture.fail(error || new Error('The browser interrupted recording.'));
      recorder.onstop=async()=>{
        releaseCapture(capture);
        let downloaded=false;
        try {
          if(session.current!==active || capture.cancelled) return;
          const blob=await sink.finish(recorder.mimeType);
          if(session.current!==active || capture.cancelled) return;
          downloadRecording(blob,recorder.mimeType,settings,sink.dispose);
          downloaded=true;
        } catch(issue) {
          if(session.current===active) setError(`Could not finish the recording. ${issue.message}`);
        } finally {
          if(!downloaded) await sink.dispose();
          if(session.current===active) {
            active.capture=null;
            active.recordAttempt=null;
            setTime(active.time);
            changePhase(active,'idle');
          }
        }
      };
      capture.releasePreview=primeCapture(recorder,stream,
        ()=>active.showcase.render(0),
        ()=>{if(session.current===active && !capture.cancelled) startPlayback(active,settings.duration,true);});
    } catch(issue) {
      if(capture) {
        capture.cancelled=true;
        if(capture.recorder.state!=='inactive') capture.recorder.stop();
      }
      releaseAudio?.();
      stream?.getTracks().forEach((track)=>track.stop());
      await sink?.dispose();
      if(session.current!==active || active.recordAttempt!==attempt) return;
      active.capture=null;
      active.recordAttempt=null;
      setError(`Could not record. ${issue.message}`);
      changePhase(active,'idle');
    }
  }

  const cut=createCut(settings.duration);
  const beat=sampleCut(cut,time);
  const playLabel=phase==='playing' ? 'Pause' : phase==='paused' && time>0 && time<settings.duration ? 'Resume' : 'Play';
  return (
    <main className={`teaser teaser--${settings.format}`}>
      <canvas ref={canvas} className="teaser-film" aria-label="Fireflipper showcase, Sports Boy versus Aisha" />
      {phase==='recording' ? (
        <section className="teaser-panel teaser-recording" aria-label="Recording controls">
          <p role="status">{time>=settings.duration ? 'Finishing export…' : 'Recording teaser'}</p>
          <progress aria-label="Recording progress" max={settings.duration} value={time} />
          <div>
            <output>{clock(time)} / {clock(settings.duration)}</output>
            <button type="button" onClick={cancelRecording} disabled={session.current?.capture?.cancelled}>
              Cancel recording
            </button>
          </div>
        </section>
      ) : (
        <details className="teaser-panel" open>
          <summary>Showcase controls</summary>
          <div>
            <button type="button" disabled={!ready} onClick={()=>configure(verticalPreset)}>30s vertical preset</button>
          </div>
          <div className="teaser-settings">
            <label>Duration
              <select disabled={!ready} value={settings.duration} onChange={(event)=>configure({duration:Number(event.target.value)})}>
                {DURATIONS.map((duration)=><option key={duration} value={duration}>{duration}s</option>)}
              </select>
            </label>
            <label>Aspect ratio
              <select disabled={!ready} value={settings.format} onChange={(event)=>configure({format:event.target.value})}>
                <option value="landscape">16:9 Landscape</option>
                <option value="portrait">9:16 Vertical</option>
              </select>
            </label>
            <label>Resolution
              <select disabled={!ready} value={settings.resolution} onChange={(event)=>configure({resolution:Number(event.target.value)})}>
                <option value={1080}>1080p</option>
                <option value={720}>720p</option>
              </select>
            </label>
          </div>
          <div className="teaser-timeline">
            <span>{beat.act.name}</span>
            <output>{clock(time)} / {clock(settings.duration)}</output>
            <input aria-label="Showcase playhead" aria-valuetext={`${clock(time)} of ${clock(settings.duration)}, ${beat.act.name}`}
              disabled={!ready} type="range" min={0} max={settings.duration} step={.01} value={time}
              onChange={(event)=>scrub(Number(event.target.value))} />
          </div>
          <div className="teaser-actions">
            <button type="button" disabled={!ready} onClick={togglePlayback}>{playLabel}</button>
            <button type="button" disabled={!ready} onClick={restart}>Restart</button>
            <button type="button" disabled={!ready || !type} onClick={record}>Record {type.includes('mp4') ? 'MP4' : 'WebM'}</button>
            {audioAvailable && (
              <button type="button" aria-label="Mute showcase sound" aria-pressed={muted} disabled={!ready} onClick={toggleMute}>
                {muted ? 'Unmute' : 'Mute'}
              </button>
            )}
            <Link to="/arena">Back to Arena</Link>
          </div>
          {!type && <p>Direct recording is unavailable in this browser.</p>}
          {!ready && !error && <p role="status">Loading fighters…</p>}
          {error && <p role="alert">{error}</p>}
        </details>
      )}
    </main>
  );
}
