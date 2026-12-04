const MAX_BYTES=64*1024*1024;
const MAX_QUEUED_BYTES=12*1024*1024;

export function recorderType(withAudio=false) {
  if(!globalThis.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return '';
  const candidates=withAudio
    ? ['video/mp4;codecs=avc1.420034,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']
    : ['video/mp4;codecs=avc1.420034','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  return candidates.find((candidate)=>MediaRecorder.isTypeSupported(candidate)) || '';
}

async function openSpool() {
  let directory;
  let name;
  try {
    directory=await navigator.storage?.getDirectory?.();
    if(!directory) return null;
    name=`fireflipper-${crypto.randomUUID()}.part`;
    const handle=await directory.getFileHandle(name,{create:true});
    if(!handle.createWritable) throw new Error('Streaming storage is unavailable.');
    const writer=await handle.createWritable();
    return {handle,writer,remove:()=>directory.removeEntry(name).catch(()=>{})};
  } catch {
    if(directory && name) await directory.removeEntry(name).catch(()=>{});
    return null;
  }
}

export async function recordingSink() {
  const spool=await openSpool();
  const chunks=[];
  let chain=Promise.resolve();
  let queued=0;
  let total=0;
  let issue;
  let closed=false;
  return {
    append(chunk,onError) {
      if(closed || issue || !chunk.size) return;
      total+=chunk.size;
      if(total>MAX_BYTES || (spool && queued+chunk.size>MAX_QUEUED_BYTES)) {
        issue=new Error('The recording exceeded its storage limit. Try 720p capture.');
        onError(issue);
        return;
      }
      if(!spool) {
        chunks.push(chunk);
        return;
      }
      queued+=chunk.size;
      chain=chain.then(()=>spool.writer.write(chunk)).catch((error)=>{
        if(!issue) {
          issue=error;
          onError(error);
        }
      }).finally(()=>{queued-=chunk.size;});
    },
    async finish(type) {
      closed=true;
      await chain;
      if(issue) throw issue;
      if(!total) throw new Error('The browser returned an empty recording.');
      if(spool) {
        await spool.writer.close();
        return spool.handle.getFile();
      }
      const blob=new Blob(chunks,{type});
      chunks.length=0;
      return blob;
    },
    async dispose() {
      closed=true;
      chunks.length=0;
      await chain;
      if(spool) {
        await spool.writer.abort().catch(()=>{});
        await spool.remove();
      }
    },
  };
}

export function downloadRecording(blob,type,{duration,format,resolution},cleanup) {
  const extension=type.includes('mp4') ? 'mp4' : 'webm';
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=`fireflipper-showcase-${duration}s-${format}-${resolution}p.${extension}`;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(()=>{
      URL.revokeObjectURL(url);
      void cleanup();
    },30000);
  }
}

export function primeCapture(recorder,stream,paint,begin) {
  const preview=document.createElement('video');
  preview.muted=true;
  preview.srcObject=stream;
  let callback;
  let timer;
  let done=false;
  function release() {
    done=true;
    clearTimeout(timer);
    if(callback!==undefined) preview.cancelVideoFrameCallback?.(callback);
    preview.pause();
    preview.srcObject=null;
  }
  function firstFrame() {
    if(done) return;
    release();
    begin();
  }
  try {
    recorder.start(1000);
    if(preview.requestVideoFrameCallback) {
      callback=preview.requestVideoFrameCallback(firstFrame);
      preview.play().catch(firstFrame);
      timer=setTimeout(firstFrame,1500);
    } else {
      timer=setTimeout(firstFrame,0);
    }
    paint();
    stream.getVideoTracks()[0]?.requestFrame?.();
    return release;
  } catch(error) {
    release();
    throw error;
  }
}
