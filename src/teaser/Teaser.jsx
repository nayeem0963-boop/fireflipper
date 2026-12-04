import { useEffect, useRef, useState } from 'react';
import { createShowcase } from './showcase.js';
import { clamp, createCut, DURATIONS, sampleCut } from './timeline.js';
import { downloadRecording, primeCapture, recorderType, recordingSink } from './capture.js';
import './teaser.css';

const initialSettings={duration:60,format:'landscape',resolution:1080};

function clock(seconds) {
  const whole=Math.floor(seconds);
  return [Math.floor(whole/60),whole%60].map((part)=>String(part).padStart(2,'0')).join(':');
}

function releaseCapture(capture) {
  capture.releasePreview?.();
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
  const type=recorderType();

  useEffect(()=>{
    let live=true;
    const previousTitle=document.title;
    document.title='Fireflipper | Street Fight Showcase';
    let showcase;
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
      const active={showcase,frame:0,time:0,phase:'idle',capture:null};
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
      showcase?.dispose();
    };
  },[]);

  function changePhase(active,next) {
    active.phase=next;
    setPhase(next);
  }

  function seek(active,next) {
    active.time=next;
    active.showcase.render(next);
    setTime(next);
  }

  function startPlayback(active,length,record=false) {
    cancelAnimationFrame(active.frame);
    const offset=active.time;
    let start;
    let lastReport=-1;
    function frame(now) {
      if(start===undefined) start=now;
      active.time=Math.min(offset+(now-start)/1000,length);
      active.showcase.render(active.time);
      if(!record && (active.time-lastReport>=.08 || active.time===length)) {
        lastReport=active.time;
        setTime(active.time);
      }
      if(active.time<length) {
        active.frame=requestAnimationFrame(frame);
      } else if(record) {
        active.frame=requestAnimationFrame(()=>{
          if(active.capture?.recorder.state==='recording') active.capture.recorder.stop();
        });
      } else {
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
      setTime(active.time);
      changePhase(active,'paused');
    } else {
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

  async function record() {
    const active=session.current;
    if(!ready || !active || !type || active.phase==='recording') return;
    cancelAnimationFrame(active.frame);
    setError('');
    changePhase(active,'recording');
    seek(active,0);
    const sink=await recordingSink();
    if(session.current!==active) {
      await sink.dispose();
      return;
    }
    let stream;
    let capture;
    try {
      stream=canvas.current.captureStream(60);
      const recorder=new MediaRecorder(stream,{
        mimeType:type,
        videoBitsPerSecond:settings.resolution===720 ? 5_200_000 : 5_600_000,
      });
      capture={
        recorder,stream,sink,cancelled:false,
        fail(issue) {
          if(capture.cancelled) return;
          capture.cancelled=true;
          cancelAnimationFrame(active.frame);
          setError(issue.message);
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
      stream?.getTracks().forEach((track)=>track.stop());
      await sink.dispose();
      if(session.current!==active) return;
      active.capture=null;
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
      {phase!=='recording' && (
        <details className="teaser-panel" open>
          <summary>Showcase controls</summary>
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
            <a href="/arena">Back to Arena</a>
          </div>
          {!type && <p>Direct recording is unavailable in this browser.</p>}
          {!ready && !error && <p role="status">Loading fighters…</p>}
          {error && <p role="alert">{error}</p>}
        </details>
      )}
    </main>
  );
}

