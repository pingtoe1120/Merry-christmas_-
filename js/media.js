// One silent looping video per moving frame, one independent player for the open card.
function movieSource(item){
  if(typeof item.video==='string')return item.video;
  if(item.type==='video'||/\.(mp4|m4v|mov|webm)([?#].*)?$/i.test(item.src||''))return item.src;
  return '';
}
function createMovies(viewer,music){
  const previews=new Map(),screen=viewer.querySelector('.film'),hint=screen.querySelector('.film-note');
  let player=null,resume=false;
  function inline(silent){
    const v=document.createElement('video');
    v.playsInline=true;v.setAttribute('webkit-playsinline','');
    v.disablePictureInPicture=true;v.disableRemotePlayback=true;
    v.controls=false;v.loop=silent;v.defaultMuted=v.muted=silent;
    v.preload=silent?'metadata':'auto';
    v.setAttribute('aria-hidden','true');
    return v
  }
  // A rotating, clipped video layer can disappear even while its clock runs.
  // Composite decoded frames into a small square and retain the last good
  // frame through pauses, dialog changes and visibility changes.
  function previewSurface(frame,v){
    const surface=document.createElement('canvas');
    surface.width=surface.height=192;
    surface.setAttribute('aria-hidden','true');
    const ctx=surface.getContext('2d');
    if(!ctx)return; // The inline video remains as a native fallback.
    frame.append(surface);
    let next=0,last=-Infinity;
    function paint(){
      const w=v.videoWidth,h=v.videoHeight,side=Math.min(w,h);
      if(!side||v.readyState<2)return;
      try{
        ctx.drawImage(v,(w-side)/2,(h-side)/2,side,side,0,0,surface.width,surface.height);
      }catch(error){
        // A seek or source change can invalidate a frame during a draw.
        if(error.name!=='InvalidStateError')throw error;
      }
    }
    function tick(now){
      next=0;
      if(document.hidden||v.paused||v.ended||v.error)return;
      if(now-last>=65){paint();last=now}
      next=requestAnimationFrame(tick);
    }
    function resume(){
      paint();
      if(!next&&!v.paused&&!document.hidden)next=requestAnimationFrame(tick);
    }
    v.addEventListener('loadeddata',paint);
    v.addEventListener('seeked',paint);
    v.addEventListener('playing',resume);
    surface.addEventListener('contextrestored',resume);
    v.addEventListener('pause',()=>{cancelAnimationFrame(next);next=0});
  }
  function attach(button,frame,item){
    const v=inline(true);
    if(item.poster){
      v.poster=item.poster;
      frame.style.backgroundImage='url('+JSON.stringify(item.poster)+')';
    }
    frame.classList.add('moving');frame.append(v);
    previewSurface(frame,v);
    const box={button,v,src:item.preview||movieSource(item),active:false};
    previews.set(button,box);
    // A missing low-resolution copy must not break a working original.
    v.onerror=()=>{
      const full=movieSource(item);
      if(box.src!==full){box.src=full;v.src=full;if(box.active)startPreview(box)}
    };
  }
  function startPreview(box){
    const {v}=box;
    if(!v.hasAttribute('src'))v.src=box.src;
    v.autoplay=true;v.muted=true;
    v.play().catch(()=>{}); // A real tap retries previews blocked by the device.
  }
  function sync(box,retry=false){
    const show=!document.hidden&&!viewer.open&&!box.button.hidden;
    if(show===box.active&&!(retry&&show&&box.v.paused))return;
    box.active=show;
    if(show)startPreview(box);
    else{box.v.autoplay=false;box.v.pause()}
  }
  function refresh(retry=false){previews.forEach(box=>sync(box,retry))}
  function visible(button){const box=previews.get(button);if(box)sync(box)}
  function stop(){
    const old=player;player=null;resume=false;
    if(old){
      old.pause();old.remove();old.removeAttribute('src');old.load();
    }
    screen.hidden=true;hint.textContent='';viewer.classList.remove('movie');
  }
  function close(){stop();music.hold(false);refresh(true)}
  function unavailable(v){
    if(player!==v)return;
    hint.textContent='影片無法播放，請確認檔案或格式';
    music.hold(false);
  }
  async function play(v){
    v.muted=false;hint.textContent='';
    try{await v.play()}
    catch(e){
      if(player!==v||e.name==='AbortError')return;
      if(e.name!=='NotAllowedError'){unavailable(v);return}
      // A camera gesture is not a trusted tap on mobile browsers.
      v.muted=true;
      hint.textContent='輕觸影片開啟原音';
      try{await v.play()}catch(err){
        if(player!==v||err.name==='AbortError')return;
        if(err.name==='NotAllowedError')hint.textContent='輕觸影片播放';
        else unavailable(v);
      }
    }
  }
  function show(item){
    stop();refresh();
    const src=movieSource(item);
    viewer.querySelector('.print').hidden=!!src;
    music.hold(!!src);
    if(!src)return;
    screen.hidden=false;viewer.classList.add('movie');
    const v=player=inline(false);
    screen.parentElement.style.setProperty('--ratio','1.77778');
    if(item.poster)v.poster=item.poster;
    v.onloadedmetadata=()=>{
      if(player===v&&v.videoHeight)screen.parentElement.style.setProperty('--ratio',v.videoWidth/v.videoHeight);
    };
    v.onerror=()=>unavailable(v);
    screen.prepend(v);
    v.src=src;
    // A fresh element starts at 0 regardless of the preview's current loop position.
    play(v);
  }
  screen.onclick=()=>{
    if(!player||player.error)return;
    if(player.ended)player.currentTime=0;
    if(player.paused||player.muted)play(player);
  };
  document.addEventListener('click',()=>refresh(true),true);
  document.addEventListener('visibilitychange',()=>{
    refresh(true);
    if(!player)return;
    if(document.hidden){resume=!player.paused;player.pause()}
    else if(resume){resume=false;play(player)}
  });
  return {attach,visible,show,close};
}
