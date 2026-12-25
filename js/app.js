'use strict';
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
const smooth=x=>x*x*(3-2*x);
const seen=new Set(),photos=GIFT.photos;
let w,h,mode='wish',elapsed=0,birth=0,angle=0,zoom=1,spread=0,end=0,tree,loc;
let waiting=false,turned=false,started=false;
let current=0,idle,noticeTimer,hold,albumPage=0,hovered,finishTime=0;
const fx=effects(),music=createMusic($('audio'),notify),hands=createHands({notify,point,dispatch,viewport:()=>({w,h,turned})});
const touches=new Map(),capacity=12;
$('stage').setAttribute('aria-label',GIFT.title);
const words=$('words');
if(Array.isArray(GIFT.letter)){
  GIFT.letter.forEach((phrases,line)=>{
    if(line)words.append(document.createTextNode('\n'));
    phrases.forEach((phrase,index)=>{
      if(index)words.append(document.createElement('wbr'));
      const span=document.createElement('span');
      span.textContent=phrase;
      words.append(span);
    });
  });
}else words.textContent=GIFT.letter;
function setMode(name){mode=document.body.dataset.mode=name;wake()}
document.addEventListener('visibilitychange',()=>{prev=0});
function wake(){
  document.body.classList.remove('idle');clearTimeout(idle);
  if(mode==='tree')idle=setTimeout(()=>document.body.classList.add('idle'),5500);
}
function notify(text,ms=2700){
  const el=$('notice');el.textContent=text;el.classList.add('show');
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('show'),ms)
}
function paint(el,photo){
  el.style.backgroundImage=photo.src?'url('+JSON.stringify(photo.src)+')':'url("assets/photos.webp")';
  el.style.backgroundSize=photo.src?'contain':'400% 300%';
  el.style.backgroundPosition=photo.src?'center':(photo.tile%4*100/3)+'% '+Math.floor(photo.tile/4)*50+'%';
}
const viewer=$('viewer'),letter=$('letter'),surprises=$('surprises');
const bonus=GIFT.giftPhotos?.length===2?GIFT.giftPhotos:[{tile:2},{blackout:true}];
const movies=createMovies(viewer,music);
const aspects=new Map();
function printPhoto(el,photo){
  paint(el,photo);
  el.dataset.photo=photo.src||'';
  el.parentElement.style.setProperty('--print-ratio',aspects.get(photo.src)||1);
  cacheAspect(photo,el);
}
function cacheAspect(photo,el){
  if(!photo.src||aspects.has(photo.src))return;
  const image=new Image();
  image.onload=()=>{
    const ratio=image.naturalWidth/image.naturalHeight;
    aspects.set(photo.src,ratio);
    if(el?.dataset.photo===photo.src)el.parentElement.style.setProperty('--print-ratio',ratio);
  };
  image.src=photo.src;
}
const minis=photos.map((photo,i)=>{
  const el=document.createElement('button');el.className='mini';el.hidden=true;
  const movie=movieSource(photo);
  el.setAttribute('aria-label',(movie?'影片 ':'相片 ')+(i+1)+' '+(photo.text||''));
  const pic=document.createElement('span');pic.className='print';
  if(movie)movies.attach(el,pic,photo);else paint(pic,photo);
  el.append(pic);
  el.onclick=()=>view(i);$('photos').append(el);return el
});
const photoLights=minis.map(fx.makePhotoLight);
// Keep a single logical coordinate space for touches, photos, and the camera.
const localPoint=(clientX,clientY)=>turned?{x:clientY,y:h-clientX}:{x:clientX,y:clientY};
const centerOf=rect=>localPoint(rect.left+rect.width*.5,rect.top+rect.height*.5);
const swipeAxis=e=>turned?e.clientY:e.clientX;
$('turnPhone').onclick=()=>{started=true;resize()};
function resize(){
  const W=innerWidth,H=innerHeight;
  const phone=W<H&&(W<=540||W<=700&&matchMedia('(any-pointer:coarse)').matches);
  if(!phone)started=true;
  waiting=phone&&!started;turned=phone&&!waiting;
  w=turned?H:W;h=turned?W:H;
  const body=document.body;
  body.style.setProperty('--stage-w',w+'px');
  body.style.setProperty('--stage-h',h+'px');
  body.classList.toggle('portrait',h>=w);
  body.classList.toggle('wide',w>h&&h<=560);
  body.classList.toggle('turned',turned);
  body.classList.toggle('waiting',waiting);
  $('turnPhone').hidden=!waiting;$('stage').inert=waiting;
  touches.clear();clearTimeout(hold);
  if(giftViewer.open)settleGift(giftPage,false);
  fx.resize(w,h);
  if(!waiting){
    tree ||= createTree($('scene'));
    tree.resize(w,h);
  }
  albumPage=Math.min(albumPage,Math.max(0,Math.ceil(photos.length/capacity)-1));
  updatePages()
}
function updatePages(){
  const total=Math.ceil(photos.length/capacity);
  $('paging').hidden=mode!=='gallery'||total<=1;
  $('pageNum').textContent=(albumPage+1)+' / '+total;
}
function page(dir){
  const pages=Math.ceil(photos.length/capacity);albumPage=(albumPage+dir+pages)%pages;updatePages()
}
$('prior').onclick=()=>page(-1);$('later').onclick=()=>page(1);
// A trusted tap unlocks the Web Audio context even on a rotated phone.
$('wish').onclick=()=>{
  if(waiting||mode!=='wish')return;
  $('wish').hidden=true;setMode('opening');
  prev=0;
  music.start(!reduced);
  if(reduced)ready();
};
function ready(){
  music.finishIntro();
  elapsed=OPENING_SECONDS;birth=1;$('skip').hidden=true;$('play').hidden=false;$('star').hidden=false;
  $('photos').inert=false;setMode('tree');update();
}
$('skip').onclick=ready;
function update(){
  const all=seen.size===photos.length;
  $('closeGallery').hidden=mode!=='gallery';
  $('star').classList.toggle('ready',all);
  $('star').setAttribute('aria-label',all?'樹頂愛心，開啟驚喜':'樹頂愛心');
  $('tip').hidden=all&&mode==='tree';
  $('tip').textContent=mode==='gallery'?'點選相框，收藏每個瞬間':'拖曳旋轉 · 長按展開相簿';
  updatePages()
}
function gallery(on){
  if(!['tree','gallery'].includes(mode))return;
  setMode(on?'gallery':'tree');zoom=1;
  $('star').hidden=on;point(null);update();
  if(!on&&seen.size===photos.length)fx.burst(w*.5,loc.oy-loc.scale*CROWN,65);
}
$('closeGallery').onclick=()=>gallery(false);
// Keep both phrases intact. A soft break preserves the original wording on wide screens.
function showNote({note='',wrapBefore}){
  const el=$('note');
  const split=wrapBefore?note.indexOf(wrapBefore):-1;
  if(split<=0){el.textContent=note;return}
  const phrase=text=>{
    const span=document.createElement('span');
    span.textContent=text;
    return span;
  };
  el.replaceChildren(phrase(note.slice(0,split)),document.createElement('wbr'),phrase(note.slice(split)));
}
function view(i){
  if(!['gallery','tree'].includes(mode))return;
  current=(i+photos.length)%photos.length;
  const photo=photos[current],from=minis[current];
  albumPage=Math.floor(current/capacity);
  seen.add(current);from.classList.add('seen');update();
  const pic=viewer.querySelector('.picture');
  if(!movieSource(photo))printPhoto(pic.querySelector('.print'),photo);
  showNote(photo);
  $('caption').textContent=photo.text||'';$('date').textContent=photo.date||'';
  $('number').textContent=String(current+1).padStart(2,'0')+'  /  '+String(photos.length).padStart(2,'0');
  viewer.querySelector('.close').setAttribute('aria-label',seen.size===photos.length?'回到樹頂愛心':'關閉相框');
  if(!viewer.open){
    const center=centerOf(from.getBoundingClientRect());
    viewer.style.transformOrigin='calc(50% + '+(center.x-w/2)+'px) calc(50% + '+(center.y-h/2)+'px)';
    viewer.showModal();
  }
  movies.show(photo);
  pic.querySelector('.legend').scrollTop=0;
}
viewer.onclose=()=>{
  if(viewer.open)return;
  movies.close();
  if(seen.size===photos.length)gallery(false);
  wake();
};
$('prev').onclick=()=>view(current-1);$('next').onclick=()=>view(current+1);
let swipeStart=null;
viewer.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  swipeStart={id:e.pointerId,x:swipeAxis(e),y:turned?e.clientX:e.clientY};
  e.target.setPointerCapture(e.pointerId);
});
viewer.addEventListener('pointercancel',()=>{swipeStart=null});
viewer.addEventListener('pointerup',e=>{
  const start=swipeStart;
  if(!start||start.id!==e.pointerId)return;
  swipeStart=null;
  const dx=start.x-swipeAxis(e),dy=start.y-(turned?e.clientX:e.clientY);
  if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy))view(current+Math.sign(dx));
});
for(const panel of [viewer,$('guide')]){
  panel.querySelector('.close').onclick=()=>panel.close();
}
$('reset').onclick=()=>location.reload();
$('expand').hidden=!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen;
$('expand').onclick=async()=>{
  try{
    const root=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch(e){notify('目前瀏覽器不支援全螢幕')}
};
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{
  const full=document.fullscreenElement||document.webkitFullscreenElement;
  $('expand').querySelector('use').setAttribute('href',full?'#less':'#full');$('expand').setAttribute('aria-label',full?'退出全螢幕':'全螢幕')
});
function finale(){
  if(seen.size<photos.length){notify('還有 '+(photos.length-seen.size)+' 個相框，收集完再來點亮愛心吧');return}
  if(mode!=='tree')return;
  hands.stop();setMode('end');finishTime=performance.now()/1000;
  giftsShown=false;
  $('play').hidden=$('star').hidden=true;zoom=1;
  fx.burst(w*.5,loc.oy-loc.scale*CROWN,260,2.2);
}
$('star').onclick=finale;
let giftsShown=false,openingBox=null;
function showGifts(){
  giftsShown=true;
  bonus.forEach(photo=>cacheAspect(photo));
  $('stage').classList.add('gifting');
  surprises.showModal();surprises.focus({preventScroll:true});
}
function unwrap(button,open){
  if(openingBox||!surprises.open)return;
  openingBox=button;
  button.classList.add('opening');
  const p=centerOf(button.getBoundingClientRect());
  if(!reduced)fx.burst(p.x,p.y-button.offsetHeight*.16,74,1.2);
  // Escape can close the chooser while the lid is moving.
  setTimeout(()=>{
    if(openingBox!==button||!surprises.open)return;
    button.classList.remove('opening');
    openingBox=null;
    open();
  },reduced?0:420);
}
// The gift has its own two pages. Drag the front photo off the black page.
const giftViewer=$('giftViewer'),giftSlide=$('giftSlide');
let giftPage=0,giftDrag=null,giftTap=false;
function moveGift(progress){
  giftSlide.style.transform='translate3d('+clamp(progress)*100+'%,0,0)';
}
function settleGift(page,animate=true){
  giftDrag=null;
  giftPage=page;
  giftSlide.style.transition=animate&&!reduced?'transform .28s cubic-bezier(.2,.72,.28,1)':'none';
  moveGift(page);
  const label=bonus[page].blackout?'全黑畫面':bonus[page].text||'照片禮物';
  giftViewer.setAttribute('aria-label',label+(page?'，向左滑回照片':'，向右滑看下一頁')+'，輕點回到兩份禮物');
}
$('photoGift').onclick=()=>unwrap($('photoGift'),()=>{
  bonus.forEach((photo,i)=>{
    const el=(i?$('giftBack'):giftSlide).firstElementChild;
    el.hidden=!!photo.blackout;
    if(!el.hidden){
      el.classList.toggle('tile',!photo.src);
      paint(el,photo);
    }
  });
  giftTap=false;
  settleGift(0,false);
  giftViewer.showModal();
});
giftViewer.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||giftDrag)return;
  giftTap=false;
  // Pick up a settling photo at its visible position, even during a return swipe.
  const position=new DOMMatrixReadOnly(getComputedStyle(giftSlide).transform).m41/w;
  giftDrag={id:e.pointerId,...localPoint(e.clientX,e.clientY),position,time:e.timeStamp,moved:false};
  giftViewer.setPointerCapture(e.pointerId);
  giftSlide.style.transition='none';
  moveGift(position);
};
giftViewer.onpointermove=e=>{
  const d=giftDrag;
  if(!d||e.pointerId!==d.id)return;
  const p=localPoint(e.clientX,e.clientY);
  if(Math.hypot(p.x-d.x,p.y-d.y)>8)d.moved=true;
  moveGift(d.position+(p.x-d.x)/w);
};
giftViewer.onpointerup=e=>{
  const d=giftDrag;
  if(!d||e.pointerId!==d.id)return;
  const p=localPoint(e.clientX,e.clientY),dx=p.x-d.x,dy=p.y-d.y;
  giftTap=!d.moved&&Math.hypot(dx,dy)<=8;
  const direction=giftPage?-1:1;
  const progress=clamp(d.position+dx/w);
  const distance=giftPage?1-progress:progress;
  const flick=dx*direction>44&&dx*direction>.5*(e.timeStamp-d.time);
  const switchPage=!giftTap&&Math.abs(dx)>Math.abs(dy)&&(distance>=.2||flick);
  settleGift(switchPage?1-giftPage:giftPage);
};
giftViewer.onlostpointercapture=giftViewer.onpointercancel=e=>{
  if(giftDrag?.id===e.pointerId)settleGift(giftPage);
};
giftViewer.onclick=e=>{
  if(giftTap||e.detail===0)giftViewer.close();
  giftTap=false;
};
giftViewer.onclose=()=>{giftDrag=null;giftTap=false};
$('cardGift').onclick=()=>unwrap($('cardGift'),()=>{
  letter.showModal();letter.scrollTop=0;
});
surprises.onclose=()=>{
  openingBox?.classList.remove('opening');openingBox=null;
  $('stage').classList.remove('gifting');
  end=spread=0;ready();
};
// Closing a gift uncovers the chooser underneath. A swipe or a drag that
// starts inside a card must not count as a tap on the backdrop.
for(const panel of [surprises,letter,viewer,$('guide')]){
  let down;
  panel.onpointerdown=e=>{
    down=e.target===panel&&e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;
  };
  panel.onpointercancel=()=>{down=null};
  panel.onclick=e=>{
    const start=down;down=null;
    if(!start||e.target!==panel||Math.hypot(e.clientX-start[0],e.clientY-start[1])>=12)return;
    const b=panel.getBoundingClientRect();
    if(panel===surprises||e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
  };
}
function point(x,y,type){
  hovered?.classList.remove('target');hovered=null;
  const cur=$('cursor');cur.hidden=x===null||$('viewer').open;if(cur.hidden)return;
  cur.style.left=x+'px';cur.style.top=y+'px';
  if(type==='指向'&&mode==='tree')angle+=(x/w-.5)*.16;
  if(mode==='gallery'){
    let nearest=Infinity;
    for(const m of minis)if(!m.hidden){
      const b=centerOf(m.getBoundingClientRect()),d=Math.hypot(b.x-x,b.y-y);
      if(d<nearest){nearest=d;hovered=m}
    }
    hovered?.classList.add('target')
  }
}
function dispatch(type,positions){
  if($('guide').open)return;
  wake();
  if($('viewer').open){
    if(type==='上一張'||type==='下一張')view(current+(type==='下一張'?1:-1));
    if(type==='張開'||type==='握拳'){$('viewer').close();if(type==='握拳')gallery(false)}
  }else if(type==='張開'){
    positions.forEach(([x,y])=>fx.burst(x,y,45,.85));gallery(true);
  }else if(type==='握拳')gallery(false);
  else if(type==='捏合'){
    if(hovered)hovered.click();else if(mode==='tree'&&seen.size===photos.length)finale();else gallery(true)
  }
}
let lastTap=0,lastTrail=0,pinchSpan=0,dragged=false,dragTime=0;
const distance=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)};
const canDrag=e=>mode==='tree'&&!e.target.closest('button,dialog');
$('stage').addEventListener('pointerdown',e=>{
  wake();if(!canDrag(e))return;
  $('stage').setPointerCapture(e.pointerId);touches.set(e.pointerId,localPoint(e.clientX,e.clientY));
  clearTimeout(hold);dragged=touches.size>1;
  if(touches.size===2)pinchSpan=distance();
  if(!dragged)hold=setTimeout(()=>{if(!dragged&&touches.size===1)gallery(true)},570);
});
$('stage').addEventListener('pointermove',e=>{
  wake();const p=touches.get(e.pointerId),now=performance.now();
  const {x,y}=localPoint(e.clientX,e.clientY);
  if(!reduced&&mode!=='opening'&&mode!=='wish'&&now-lastTrail>26&&!e.target.closest('button')){fx.burst(x,y,2,.18);lastTrail=now}
  if(!p)return;
  const dx=x-p.x;
  if(Math.hypot(dx,y-p.y)>3||touches.size>1){dragged=true;clearTimeout(hold)}
  if(!dragged)return;
  p.x=x;p.y=y;
  if(touches.size===2){const span=distance();zoom=clamp(zoom*span/Math.max(1,pinchSpan),.74,1.28);pinchSpan=span}
  else angle+=dx*.011;
  dragTime=now;
});
function up(e){
  clearTimeout(hold);
  if(!touches.delete(e.pointerId))return;
  if(e.type==='pointerup'&&!dragged&&mode==='tree'){
    const now=performance.now(),{x,y}=localPoint(e.clientX,e.clientY);
    if(lastTap&&now-lastTap<320)heartBurst(x,y);
    else fx.burst(x,y,24,.65);
    lastTap=now
  }
}
$('stage').addEventListener('pointerup',up);$('stage').addEventListener('pointercancel',up);
function heartBurst(x,y){
  for(let i=0;i<60;i++){const u=i*Math.PI/30;
    fx.burst(x+76*Math.sin(u)**3,y-4.6*(13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u)),3,.12)}
}
$('stage').addEventListener('wheel',e=>{if(canDrag(e)){zoom=clamp(zoom-e.deltaY*.001,.74,1.28);wake()}});
document.addEventListener('keydown',e=>{
  wake();const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(giftViewer.open){
    if(dir){e.preventDefault();settleGift(dir>0?1:0)}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();giftViewer.close()}
    return;
  }
  if(viewer.open){if(dir)view(current+dir);return}
  if($('guide').open)return;
  if(mode==='tree')angle+=dir*.28;
  if(mode==='gallery'){if(e.key==='Escape')gallery(false);else if(dir&&photos.length>capacity)page(dir)}
});
// Top to bottom along the actual spiral, offset between turns to keep neighbouring frames apart.
const stops=[.218,.277,.328,.395,.477,.536,.606,.672,.723,.795,.871,.922];
const ornaments=photos.map((_,i)=>{
  const q=photos.length===1?.5:i/(photos.length-1);
  const u=q*(stops.length-1),j=Math.min(stops.length-2,Math.floor(u));
  return {
    level:stops[j]+(stops[j+1]-stops[j])*(u-j),
    tilt:Math.sin(i*6.99+1)*10,
    // The lowest star was left first. Wait for the last shell before unfolding it.
    start:FIREWORK_END+(1-q)*(OPENING_SECONDS-FIREWORK_END-.74)
  }
});
function unfold(m,progress,opacity){
  m.firstElementChild.style.opacity=opacity*easeBetween(progress,.23,.76);
  if(progress>=1){
    // Also clear a partial reveal when the opening is skipped.
    if(m.style.clipPath)m.style.clipPath='';
    return 1;
  }
  const corners=easeBetween(progress,.1,.79);
  const lo=38*(1-corners)+'%',hi=62+38*corners+'%';
  m.style.clipPath='polygon(50% 0,'+hi+' '+lo+',100% 50%,'+hi+' '+hi+',50% 100%,'+lo+' '+hi+',0 50%,'+lo+' '+lo+')';
  return .68+.39*easeBetween(progress,.06,.73)-.07*easeBetween(progress,.73,1);
}
function layout(t){
  const {scale,ox,oy}=loc;
  const n=Math.min(capacity,photos.length-albumPage*capacity);
  const cols=Math.min(n,h>=w?3:(h<=560||w/h>1.85?6:4));
  const rows=Math.ceil(n/cols), top=h<=560?57:Math.max(90,h*.12),bottom=h<=560?69:Math.max(130,h*.17);
  const gapY=(h-top-bottom)/rows,gapX=Math.min((w*(h<=560?.854:.89))/cols,gapY*1.55);
  const large=Math.max(28,Math.min(gapX*.71,gapY*.68,142)),small=clamp(loc.photoScale*.072,25,69);
  const k=smooth(spread),opening=mode==='opening';
  minis.forEach((m,i)=>{
    const idx=i-albumPage*capacity,{level,tilt,start}=ornaments[i];
    const p=ribbonPoint(level,loc.angle),dep=p.depth;
    const tx=ox+scale*p.x,ty=oy-scale*p.y;
    const front=easeBetween(dep,-.47,.16);
    const f=opening?clamp((elapsed-start)/.69):1;
    const passed=loc.growth-(1-level);
    if(opening&&passed>0&&f<.76){
      const depth=easeBetween(dep,-.78,.36);
      fx.memoryStar(tx,ty,clamp(scale*.036,10,25)*(.82+.18*depth),tilt*Math.PI/180,
        .73+.27*depth,passed,f,elapsed*3.7+i*2.4);
    }
    const visible=mode!=='end'&&f>0&&(k<.98||idx>=0&&idx<n);
    const hidden=!visible;
    if(m.hidden!==hidden){m.hidden=hidden;movies.visible(m)}
    if(!visible)return;
    const count=Math.min(cols,n-Math.floor(idx/cols)*cols);
    const gx=w*.5+(idx%cols-(count-1)*.5)*gapX;
    const gy=top+(Math.floor(idx/cols)+.5)*gapY+(reduced?0:Math.sin(t*.77+i*4)*gapY*.037);
    const turning=1-easeBetween(f,.54,1);
    const alpha=front+(1-front)*.68*turning;
    const size=small*(1+.24*dep)*(1-k)+k*large;
    const x=tx+(gx-tx)*k,y=ty+(gy-ty)*k;
    // The image disappears into the branches before the last grains of light.
    const nestled=k<.58;
    m.classList.toggle('nestled',nestled);
    const image=easeBetween(dep,-.135,.18);
    const clarity=image+(1-image)*Math.max(.51*turning,easeBetween(k,0,.58));
    const magnify=unfold(m,f,clarity);
    if(nestled&&alpha>.002)photoLights[i](reduced?0:t,level,loc.angle,tilt*(1-.4*k),scale,size,dep,f);
    m.style.width=size.toFixed(1)+'px';
    m.style.opacity=easeBetween(f,.07,.38)*(alpha+(1-alpha)*k);
    m.style.pointerEvents=!opening&&(k>.5||dep>-.02)?'auto':'none';
    m.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+tilt*(1-.4*k)+'deg)'+(f<1?' scale('+magnify+')':'');
  });
  if(!$('star').hidden){
    $('star').style.width=scale*.152+'px';
    $('star').style.transform='translate('+ox+'px,'+(oy-CROWN*scale)+'px) translate(-50%,-50%)';
  }
}
let prev=0,lag=0,lastDraw=0;
function frame(ms){
  requestAnimationFrame(frame);
  const t=ms*.001,step=prev?Math.max(0,t-prev):0,dt=Math.min(.1,step);prev=t;
  if(document.hidden){prev=0;return}
  if(giftViewer.open)return;
  if(waiting){
    if(ms-lastDraw>50){fx.frame(t,'waiting',0,null,0);lastDraw=ms}
    return;
  }
  if(mode==='wish'){
    if(!lastDraw||ms-lastDraw>32){fx.frame(t,'wish',0,null,0);lastDraw=ms}
    return;
  }
  const dialogOpen=viewer.open||$('guide').open||letter.open;
  if(dialogOpen&&ms-lastDraw<75)return;
  lastDraw=ms;
  const beat=music.beat();
  if(mode==='opening'){
    // Audio time is paused together with the scene in a background tab.
    const fromSound=music.openingTime();
    elapsed=Math.min(OPENING_SECONDS,fromSound===null?elapsed+step:Math.max(elapsed,fromSound));
    birth=elapsed/OPENING_SECONDS;
    if(birth===1)ready();
  }
  if(mode==='end'){
    const e=(t-finishTime)*(reduced?4:1);
    spread=smooth(clamp(e/1.1));end=smooth(clamp((e-.9)/1.75));
    if(e>=3.2&&!giftsShown)showGifts();
  }else{
    let goal=mode==='gallery'?1:0;
    spread+=clamp(goal-spread,-dt*1.3,dt*1.3);
  }
  if(!reduced&&!dialogOpen&&ms-dragTime>1500&&!touches.size)angle+=dt*(mode==='tree'?.132:.12);
  if(!dialogOpen){lag=dt>.041?lag+1:Math.max(0,lag-1);if(lag>28){tree.reduce();lag=0}}
  const sinceReveal=elapsed-(HEART_TIME+.74);
  const light=mode==='opening'&&sinceReveal>=0&&sinceReveal<1.55?sinceReveal/1.06:-1;
  loc=tree.render(reduced?0:t,angle,birth,smooth(spread),end,zoom,beat,light);
  fx.frame(t,mode,elapsed,loc,beat);
  layout(t);
  tree.present();
}
$('photos').inert=true;
window.addEventListener('resize',resize);resize();requestAnimationFrame(frame);
