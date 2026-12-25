function createHands({notify,point,dispatch,viewport}){
  const button=$('gesture'),feed=$('camera'),sk=$('skeleton'),pen=sk.getContext('2d');
  let tracker,stream,enabled=false,init=0,stamp=-1,pressed='',since=0,last='',lastSwipe=0,origin=null,prev=0,epoch=0;
  const links=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]];
  function draw(h){
    pen.clearRect(0,0,216,190);
    const xs=h.map(p=>p.x),ys=h.map(p=>p.y);
    const mid=a=>(Math.min(...a)+Math.max(...a))/2;
    const z=158/Math.max(.05,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
    const map=h.map(p=>[108-(p.x-mid(xs))*z,95+(p.y-mid(ys))*z]);
    pen.lineWidth=3;pen.strokeStyle='#ffbdd8';pen.fillStyle='#fff0d6';
    for(let list of links){pen.beginPath();list.forEach(i=>pen.lineTo(...map[i]));pen.stroke()}
    for(let p of map){pen.beginPath();pen.arc(...p,4,0,Math.PI*2);pen.fill()}
  }
  function detect(h,t){
    if(!h){
      $('pose').textContent='尋找手掌';pen.clearRect(0,0,216,190);point(null);
      pressed=last='';origin=null;return
    }
    const {w,h:height,turned}=viewport();
    // Mirror the selfie feed in the same frame as the rotated stage.
    const rotate=turned&&feed.videoHeight>feed.videoWidth;
    if(rotate)h=h.map(p=>({x:1-p.y,y:p.x}));
    const aspect=rotate?feed.videoHeight/feed.videoWidth:feed.videoWidth/feed.videoHeight;
    draw(h);
    const d=(a,b)=>Math.hypot((h[a].x-h[b].x)*aspect,h[a].y-h[b].y);
    const open=[8,12,16,20].map(i=>d(i,0)>d(i-2,0)*1.14);
    const n=open.filter(Boolean).length,pinch=d(4,8)<d(0,9)*.35;
    const type=pinch&&(n>0||d(8,0)>d(0,9)*1.23)?'捏合':n>=3?'張開':n===0?'握拳':open[0]?'指向':'移動';
    $('pose').textContent=type;
    function coords(p){return [(.5+(.5-p.x)*1.48)*w,(.5+(p.y-.45)*1.44)*height]}
    const [x,y]=coords(h[8]);
    if(type==='指向'||type==='張開'||!$('cursor').offsetWidth)point(x,y,type);
    if(type!==pressed){since=t;pressed=type}
    const center=1-h[9].x;
    if(!origin||t-origin.t>400)origin={x:center,t};
    if($('viewer').open&&Math.abs(center-origin.x)>.19&&t-lastSwipe>700){
      dispatch(center>origin.x?'上一張':'下一張');lastSwipe=t;origin=null;last=type;return
    }
    if(type!==last&&t-since>(type==='張開'&&$('viewer').open?520:130)&&t-lastSwipe>600){
      last=type;dispatch(type,[4,8,12,16,20].map(i=>coords(h[i])))
    }
  }
  function loop(t){
    if(!enabled)return;
    if(t-prev>90&&feed.readyState>=2&&stamp!==feed.currentTime){
      prev=t;stamp=feed.currentTime;
      try{detect(tracker.detectForVideo(feed,t).landmarks[0],t)}
      catch(e){stop();notify('手勢辨識暫停，仍可使用觸控或滑鼠');return}
    }
    epoch=requestAnimationFrame(loop);
  }
  function stop(){
    ++init;enabled=false;cancelAnimationFrame(epoch);stream?.getTracks().forEach(track=>track.stop());
    stream=null;feed.srcObject=null;point(null);pressed=last='';origin=null;
    $('tracking').hidden=true;button.setAttribute('aria-pressed',false);
    button.title='操作說明與手勢魔法';button.setAttribute('aria-label',button.title);$('allow').textContent='開啟手勢魔法';
  }
  async function start(){
    if(enabled){stop();notify('已關閉鏡頭');return}
    if(location.protocol==='file:'){notify('手勢魔法需要透過本機伺服器或 HTTPS 網站開啟，現在可用觸控或滑鼠。',5800);return}
    if(!navigator.mediaDevices?.getUserMedia){notify('請使用支援鏡頭的 Safari 或 Chrome，並透過 HTTPS 或 localhost 開啟。',5200);return}
    let id=++init; enabled=true;
    button.setAttribute('aria-pressed',true);button.title='停止手勢魔法';button.setAttribute('aria-label',button.title);
    $('allow').textContent='停止手勢魔法';$('tracking').hidden=false;
    $('pose').textContent='等待鏡頭';
    try{
      const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360}},audio:false});
      if(init!==id){input.getTracks().forEach(t=>t.stop());return}
      stream=input;feed.srcObject=input;await feed.play();
      if(init!==id)return;
      $('pose').textContent='載入魔法…';
      if(!tracker){
        const {FilesetResolver,HandLandmarker}=await import('../vendor/vision_bundle.mjs');
        const wasm=await FilesetResolver.forVisionTasks(new URL('vendor/wasm',document.baseURI).href);
        if(init!==id)return;
        const model=await HandLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:new URL('vendor/hand_landmarker.task',document.baseURI).href},runningMode:'VIDEO',numHands:1});
        if(init!==id){model.close();return}
        tracker=model;
      }
      notify('張開手掌，試試讓星光散開');epoch=requestAnimationFrame(loop);
    }catch(e){if(init===id){stop();notify(e.name==='NotAllowedError'?'未取得鏡頭權限，仍可用觸控或滑鼠操作。':'無法啟動鏡頭或模型，仍可用觸控或滑鼠操作。',4600)}}
  }
  button.onclick=()=>{if(enabled)start();else $('guide').showModal()};
  $('allow').onclick=()=>{$('guide').close();start()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
  return {stop};
}
