function effects(){
  const snow=$('snow'),sky=$('aurora');
  const c=snow.getContext('2d'),a=sky.getContext('2d');
  const opening=createOpening(c,glow,haze,star);
  const lake=createWinterLake(haze,star);
  const rand=Math.random,cos=Math.cos,sin=Math.sin,tau=Math.PI*2;
  const seeds=Array.from({length:650},()=>[rand(),rand(),rand(),rand()]);
  let w,h,particles=[],last=0,meteor=0,meteorX=0;
  function resize(W,H){
    w=W;h=H;opening.resize(w,h);const d=Math.min(devicePixelRatio,1.75);
    snow.width=w*d;snow.height=h*d;c.setTransform(d,0,0,d,0,0);
    sky.width=Math.min(900,Math.max(360,Math.round(w*.78)));sky.height=Math.round(sky.width*h/w);scenery();
  }
  function glow(ctx,x,y,r,color){
    let grad=ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');ctx.fillStyle=grad;
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  function star(ctx,x,y,r,lit=false){
    if(lit)glow(ctx,x,y,r*1.8,'#ffe2f2bb');
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r*.76,y);ctx.quadraticCurveTo(x,y,x,y+r);ctx.quadraticCurveTo(x,y,x-r*.76,y);ctx.quadraticCurveTo(x,y,x,y-r);
    ctx.fillStyle=lit?'#fff9fe':'#fff1f5';ctx.fill()
  }
  // The on-screen paths use the same launch directions as the tree's particles.
  function supernova({age,ox,oy,scale,extent,rays,mobile}){
    const x=ox,y=oy-scale*extent[2],s=Math.min(w,h);
    c.save();
    if(age<.85){
      const pop=1-Math.exp(-5.1*age);
      c.globalAlpha=(1-age/.85)**2;
      glow(c,x,y,s*(.2+pop*.66),'#ff8d9099');
      glow(c,x,y,s*(.09+pop*.33),'#ffe2f3de');
      haze(c,x,y,w*(.25+.45*pop),s*(.021-.018*pop),'#ffe8ff');
      c.globalAlpha*=1-easeBetween(age,.11,.39);
      haze(c,x,y,s*.009,s*(.1+pop*.15),'#fff3fc');
      star(c,x,y,s*(.068+.013*pop),true);
      // A broken wave of sparks skips over the plane of the galaxy.
      for(let i=0;i<(mobile?124:225);i++){
        const [a,b,q,z]=seeds[i],turn=a*tau+pop*.17;
        const r=(.04+pop*.99)*(.92+.15*b);
        const X=x+extent[0]*scale*r*cos(turn),Y=y+s*(.255*r*sin(turn)+(q-.5)*.053);
        c.globalAlpha=(1-easeBetween(age,.22,.85))*(.38+.6*z);
        if(i%13===0)star(c,X,Y,2+z*3,true);
        else{c.fillStyle='#fff2fe';c.fillRect(X,Y,1+z,1+z)}
      }
    }
    const p={};
    for(const ray of rays){
      const {x:u,y:v,z,glint,delay}=ray;
      const air=age-delay,life=1.19+glint*.89;
      if(air<0||air>=life)continue;
      const strength=(1-easeBetween(air,.46,life))*(.58+glint*.42);
      const width=(.76+glint*1.25)*Math.min(1.23,s/540);
      const tail=(.085+glint*.14)*(.47+.53*easeBetween(air,.1,.6));
      const n=mobile?5:8;
      c.strokeStyle=z>.2?'#ff99b4':'#dfe5ff';
      let headX,headY,px,py;
      for(let j=0;j<=n;j++){
        const k=j/n,t=air-k*tail;
        if(t<0)break;
        plumePoint(u,v,z,t,extent,p);
        const X=ox+scale*p.x,Y=oy-scale*p.y;
        if(j===0){headX=X;headY=Y}
        else{
          c.globalAlpha=strength*(1-.91*k)*.79;
          c.lineWidth=Math.max(.35,width*(1-.86*k));
          c.beginPath();c.moveTo(px,py);c.lineTo(X,Y);c.stroke();
        }
        px=X;py=Y;
      }
      c.globalAlpha=strength*(.78+.22*cos(17*air+glint*41));
      if(glint>.72)star(c,headX,headY,width*3.8,true);
      else{c.fillStyle='#ffebfa';c.fillRect(headX,headY,width+1,width+1)}
    }
    c.restore();
  }
  // Follow the physical ribbon, dimming the tail when it passes behind the tree.
  function garland({ox,oy,angle,scale,mobile},level,direction,power){
    const n=mobile?44:78,span=direction>0?.15:.088;
    const unit=Math.min(1.6,Math.max(.72,scale/460));
    c.save();
    let px,py;
    for(let i=0;i<=n;i++){
      const t=i/n,v=level-direction*t*span;
      if(v<0||v>1.015)continue;
      const p=ribbonPoint(v,angle);
      const x=ox+scale*p.x,y=oy-scale*p.y;
      const front=(direction>0?.22:.64)+(direction>0?.78:.36)*easeBetween(p.depth,-.55,.27);
      c.globalAlpha=power*(1-t)**1.4*front;
      if(px!==undefined){
        c.beginPath();c.moveTo(px,py);c.lineTo(x,y);
        c.strokeStyle=direction>0?'#ffc8de':'#ff92c8';c.lineWidth=unit*(.5+2.6*(1-t));c.stroke();
      }
      if(i===0){
        glow(c,x,y,unit*42,direction>0?'#ffa3cdc9':'#ff92c8aa');
        haze(c,x,y,unit*42,unit*2.5,'#fff5fa');
        star(c,x,y,unit*(direction<0?20:15),true);
        if(direction<0){
          haze(c,x,y,unit*2,unit*35,'#ffe9ffbf');
          glow(c,x,y,unit*14,'#fff7fceb');
        }
      }else{
        const [,b,q,z]=seeds[310+i];
        const width=(.003+.053*t)*scale;
        star(c,x+(b-.5)*width,y+(q-.5)*width,unit*(1.1+z*3),i%7===0);
      }
      px=x;py=y;
    }
    c.restore();
  }
  // A champagne-coloured, faceted sparkle. Cache the soft edges once for all twelve stops.
  const jewel=document.createElement('canvas');
  jewel.width=jewel.height=192;
  {
    const g=jewel.getContext('2d');
    g.translate(96,96);
    const halo=g.createRadialGradient(0,0,0,0,0,94);
    for(const [at,tint] of [[0,'#fffce7'],[.13,'#ffe4a8'],[.28,'#ffad6977'],[.51,'#c1416263'],[1,'#9d284000']])halo.addColorStop(at,tint);
    g.fillStyle=halo;g.fillRect(-96,-96,192,192);
    for(let i=0;i<8;i++){
      const diagonal=i%2,len=diagonal?25:50;
      g.beginPath();g.moveTo(-10,-8);g.quadraticCurveTo(-3,-14,0,-len);
      g.quadraticCurveTo(3,-14,10,-8);g.lineTo(0,2);g.closePath();
      g.fillStyle=diagonal?'#ffdf9ee0':'#fff5ca';
      g.strokeStyle='#ad582c97';g.lineWidth=1.7;g.stroke();g.fill();
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-len);g.lineTo(6,-9);g.fillStyle='#ffffff';g.fill();
      g.rotate(Math.PI/4);
    }
    g.globalCompositeOperation='lighter';
    star(g,0,0,36);glow(g,0,0,23,'#fff3b5cb');
  }
  function memoryStar(x,y,r,tilt,alpha,birth,open,phase){
    // The leading sparkle passes once. A smaller, still-twinkling one stays on the same branch.
    const appear=easeBetween(birth,0,.022),spark=appear*(1-easeBetween(birth,.022,.091));
    const flare=easeBetween(open,0,.20)*(1-easeBetween(open,.20,.76));
    const radius=r*(1+.085*sin(phase)+.28*spark+.4*flare);
    if(x<-radius*3||x>w+radius*3||y<-radius*3||y>h+radius*3)return;
    c.save();c.translate(x,y);c.rotate(tilt);
    c.globalCompositeOperation='source-over';
    c.globalAlpha=alpha*appear*(1-easeBetween(open,.25,.68));
    c.drawImage(jewel,-radius*2,-radius*2,4*radius,4*radius);
    if(flare>0||spark>0){
      c.globalCompositeOperation='lighter';
      c.globalAlpha=alpha*Math.max(flare,spark);
      haze(c,0,0,3*r,.11*r,'#ffe5a5');
      glow(c,0,0,1.62*r,'#ffdaa49e');
      if(flare>0){
        for(let j=0;j<8;j++){
          const a=j*tau/8+.2,dist=r*(.68+open*(j%2?2.55:1.79));
          star(c,cos(a)*dist,sin(a)*dist,r*(j%2?.17:.106));
        }
      }
    }
    c.restore();
  }

  // Use a soft, grainy edge on the small tree ornaments. Only the mask and
  // light are generated here. Media and its full-size viewer stay untouched.
  function squareCanvas(n){
    const el=document.createElement('canvas');el.width=el.height=n;return el;
  }
  const edge=squareCanvas(128),edgeCtx=edge.getContext('2d');
  const mask=edgeCtx.createImageData(128,128);
  let grain=1409;
  function random(){return (grain=Math.imul(1664525,grain)+1013904223>>>0)/4294967296}
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=(x-63.5)/64,v=(y-63.5)/64;
    const d=(u**6+v**6)**(1/6);
    mask.data[(y*128+x)*4+3]=255*(1-easeBetween(d+.095*(random()-.5),.81,1.04));
  }
  edgeCtx.putImageData(mask,0,0);
  $('photos').style.setProperty('--feather','url("'+edge.toDataURL()+'")');

  // Positions are local to a 160-pixel sprite. The image spans its middle 80 pixels.
  const frost=squareCanvas(160),glass=frost.getContext('2d');
  const pixels=glass.createImageData(160,160);
  for(let y=0;y<160;y++)for(let x=0;x<160;x++){
    const d=((x-79.5)**6+(y-79.5)**6)**(1/6)-38;
    if(Math.abs(d)>23)continue;
    const i=(y*160+x)*4;
    const a=Math.atan2(y-79.5,x-79.5);
    const arc=.56+.26*sin(a*3+.5)+.18*cos(a*7);
    const shine=Math.exp(-d*d/4.5)*(.41+.59*random());
    pixels.data[i]=255;
    pixels.data[i+1]=115+116*shine;
    pixels.data[i+2]=178+66*shine;
    pixels.data[i+3]=255*arc*(shine+.30*Math.exp(-d*d/82));
  }
  glass.putImageData(pixels,0,0);
  function makePhotoLight(frame,index){
    const dust=squareCanvas(160),g=dust.getContext('2d');
    const el=squareCanvas(160),ink=el.getContext('2d');
    el.className='stardust';el.setAttribute('aria-hidden','true');frame.append(el);
    g.translate(80,80);ink.translate(80,80);
    g.save();g.rotate(index%4*Math.PI/2);g.drawImage(frost,-80,-80);g.restore();
    g.globalCompositeOperation='lighter';
    const rim=[];
    for(let j=0;j<242;j++){
      const a=random()*tau,dx=cos(a),dy=sin(a);
      const r=(39+(random()+random()-1)*(j%3?6:19))/(dx**6+dy**6)**(1/6);
      const x=dx*r,y=dy*r;
      if(j<32)glow(g,x,y,9+random()*14,'#ff88bc35');
      g.fillStyle=j%3?'#fff8ef':'#ffb8db';
      g.globalAlpha=.34+.66*random();
      const d=.85+random()**3*2.24;g.fillRect(x,y,d,d);
      if(j<12)rim.push({x,y,a,phase:random()*tau});
    }
    let last=-Infinity;
    return (t,level,view,tilt,scale,size,depth,open)=>{
      if(open===1&&t>last&&t-last<1/30)return;
      last=t;ink.clearRect(-80,-80,160,160);
      const front=easeBetween(depth,-.16,.42),scatter=1-front;
      const flash=1-easeBetween(open,.44,1);
      ink.globalAlpha=(.18+.73*front)*(.95+.05*sin(t*2+index));
      ink.drawImage(dust,-80,-80);
      ink.globalCompositeOperation='lighter';
      for(const d of rim){
        const phase=d.phase+t*1.85,lit=(.5+.5*sin(phase))**3;
        const drift=(3+scatter*24+flash*10)*(.5+.5*cos(phase*.7));
        const x=d.x+cos(d.a)*drift,y=d.y+sin(d.a)*drift;
        ink.globalAlpha=.34+.66*lit;
        star(ink,x,y,2.3+lit*(7+5*flash),lit>.68);
      }
      // Continue each strand from the actual 3D spiral. The middle passes
      // behind the picture, while the near side glitters across the edge.
      const center=ribbonPoint(level,view),ratio=160*scale/(size*1.8);
      const step=.95*size/scale/Math.max(1,ribbonRadius(level)*34);
      const rot=tilt*Math.PI/180,cx=cos(rot),sx=sin(rot);
      for(const side of [-1,1]){
        let px=0,py=0;
        for(let j=1;j<=13;j++){
          const p=ribbonPoint(level+side*step*j/13,view);
          const dx=(p.x-center.x)*ratio,dy=(center.y-p.y)*ratio;
          const x=dx*cx+dy*sx,y=dy*cx-dx*sx;
          const d=(x**6+y**6)**(1/6);
          const amount=easeBetween(d,26,39)*(1-easeBetween(d,41,74));
          if(amount>0){
            const near=easeBetween(p.depth-depth,-.08,.08);
            ink.globalAlpha=amount*(.26+.67*near);
            ink.beginPath();ink.moveTo(px,py);ink.lineTo(x,y);
            ink.lineWidth=4.5;ink.strokeStyle='#ff8ab885';ink.stroke();
            ink.lineWidth=1.5;ink.strokeStyle='#ffe3ec';ink.stroke();
            if(j%2)star(ink,x,y,2.6+2.2*cos(j+side*t*3.2+index));
          }
          px=x;py=y;
        }
      }
      ink.globalAlpha=1;ink.globalCompositeOperation='source-over';
    }
  }
  function afterglow(location){
    const {light:level,ox,oy,scale}=location;
    const ignition=1-easeBetween(level,0,.48);
    if(ignition>0){
      c.save();c.globalAlpha=ignition;
      const y=oy-scale*CROWN;
      glow(c,ox,y,scale*.23,'#ff96b953');
      haze(c,ox,y,scale*.56,scale*.011,'#ffeafaca');
      haze(c,ox,y,scale*.006,scale*.15,'#ffdde785');
      c.restore();
    }
    if(level<1.16)garland(location,level,1,easeBetween(level,0,.14));
  }
  // A few brighter embers keep a short exposure trail. Follow the same spark
  // through free fall, contact, angular acceleration and the falling curtain.
  function embers(seconds,{disk,scale,mobile}){
    const final=seconds>FLASH;
    const age=seconds-(final?FLASH:BLOOM);
    if(age<.08||(!final&&age>2.84)||(final&&age>3.81)||disk.y>h*1.36)return;
    const {x:cx,y:floor,rx,ry}=disk;
    const unit=Math.max(.8,Math.min(w,h)/594);
    const origin=h*(final?.36:.554);
    const count=mobile?83:139;
    const k=final?easeBetween(seconds,11.36,12.12):easeBetween(age,.06,.39)*(1-easeBetween(age,2.14,2.79));
    if(!k)return;
    c.save();c.lineCap='round';
    for(let i=0;i<count;i++){
      const [u,v,q,z]=seeds[i+258];
      const touch=final?1.54+.61*q:.51+.65*q;
      const release=12.86-FLASH+u*.68;
      const drop=final?Math.max(0,age-release):0;
      const strength=k*(.49+.51*v)*(1-easeBetween(drop,.24,.62));
      if(strength<.01)continue;
      const r0=.61+.49*z,arm=tau*(i%3)/3+u*1.35;
      const length=drop>0?.064:age<touch?.083:.13;
      let px,py;
      for(let j=0;j<=5;j++){
        const step=j/5,now=age-step*length;
        if(now<0)break;
        const a=Math.min(1,now/touch);
        const down=Math.max(0,now-touch),drift=final?Math.max(0,now-release):0;
        const turn=down-.134*(1-Math.exp(-7.46*down));
        const r=r0*a*(1.87-.87*a)*Math.exp(-(final?.46:.88)*turn);
        const angle=arm+q*.51+(.27+.12*z)*a+(2.71+v)*turn-3.2*drift;
        const X=cx+rx*r*cos(angle);
        const Y=floor-ry*r*sin(angle)-(1-a)*(floor-origin+h*(.32+1.23*q)*a)
             +h*drift*drift*(.61+.56*q);
        if(j){
          c.globalAlpha=strength*(1-.86*step)*.79;
          c.lineWidth=unit*(1.22-.79*step);
          c.strokeStyle=i%4?'#ffbed6':'#ffe9cd';
          c.beginPath();c.moveTo(px,py);c.lineTo(X,Y);c.stroke();
        }else{
          c.globalAlpha=strength*(.77+.22*cos(now*17+q*113));
          if(i%4===0)star(c,X,Y,unit*(2.2+v*3.21),i%12===0);
          else{c.fillStyle='#fff1f6';c.fillRect(X-unit,Y-unit,unit*1.65,unit*1.65)}
          if(now>touch&&now<touch+.19){
            c.globalAlpha*=1-(now-touch)/.19;
            haze(c,X,Y,unit*13,unit*2,'#ffbbe589');
          }
        }
        px=X;py=Y;
      }
    }
    c.restore();
  }
  // Cache a low-intensity rose glow inside the branches. It is scaled with
  // the tree so it stays separate from the black sky and the aurora.
  const innerGlow=document.createElement('canvas');
  innerGlow.width=innerGlow.height=384;
  const soft=innerGlow.getContext('2d');
  soft.globalCompositeOperation='lighter';
  for(let i=0;i<15;i++){
    const t=(i+.5)/15;
    haze(soft,192,15+t*336,12+t*173,39+26*t,'#ed679122');
  }
  function starlight(seconds,location,beat){
    const {ox,oy,scale,disk}=location;
    const {x,y,rx,ry,light,settle}=disk;
    c.save();

    if(light>.001){
      const landed=disk.age<0?light:light*settle*(1-easeBetween(seconds,12.58,13.45));
      c.globalAlpha=landed;
      haze(c,x,y,rx*1.04,ry*1.09,'#e7abfb31');
      haze(c,x,y,rx*.5,ry*.53,'#ff99c944');
      c.globalAlpha=landed*(1-settle*.85);
      glow(c,x,y,scale*.122,'#ffacdc70');
      haze(c,x,y,scale*.23,scale*.013,'#ffdeef80');
      star(c,x,y,scale*(.024+beat*.01),true);
    }
    if(!still&&location.age>=0&&location.age<2.1)supernova(location);
    if(!still&&disk.light>.001)embers(seconds,location);
    const grow=easeBetween(seconds,CLIMB+.16,9.24);
    if(grow>0){
      c.save();c.globalAlpha=grow;
      // Leave the space above the highest finished whorl transparent.
      c.beginPath();c.rect(0,oy-scale*(location.growth-.41),w,2*h);c.clip();
      c.drawImage(innerGlow,ox-scale*.554,oy-scale*.529,scale*1.108,scale*1.108);
      haze(c,ox,oy+scale*.20,scale*.50,scale*.60,'#ed75aa10');
      haze(c,ox,oy+scale*.495,scale*.49,scale*.063,'#f88cb249');
      c.restore();
    }
    c.globalAlpha=1;
    if(seconds>=CLIMB&&seconds<HEART_TIME+.12){
      garland(location,Math.max(0,1-location.growth),-1,easeBetween(seconds,CLIMB,CLIMB+.28));
    }
    if(location.light>=0)afterglow(location);
    if(seconds>HEART_TIME){
      const k=easeBetween(seconds,HEART_TIME,HEART_TIME+.7);
      const y=oy-scale*CROWN;
      c.globalAlpha=k;
      glow(c,ox,y+scale*.028,scale*(.124+beat*.012),'#ff83b848');
    }
    c.restore();
  }
  // Keep the gaps between stars completely black. The aurora is its own layer.
  function layer(parent){
    const canvas=document.createElement('canvas');
    document.querySelector(parent).append(canvas);
    return canvas.getContext('2d');
  }
  const night=layer('#sky');
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let horizon,skyPhase=0;
  const twoPi=2*Math.PI;
  function noise1(i){
    const n=sin(i*31.771+41.31)*17037.841;
    return n-Math.floor(n);
  }
  function noise(x){
    const i=Math.floor(x),f=x-i;
    return noise1(i)+(noise1(i+1)-noise1(i))*f*f*(3-2*f);
  }
  function haze(ctx,x,y,rx,ry,color){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);glow(ctx,0,0,1,color);ctx.restore()
  }
  function scenery(){
    const tall=h>=w;
    horizon=tall?.49:.435;
    const d=Math.min(1.65,devicePixelRatio,2048/Math.max(w,h));
    night.canvas.width=Math.round(w*d);night.canvas.height=Math.round(h*d);
    night.setTransform(night.canvas.width/w,0,0,night.canvas.height/h,0,0);
    let seed=141225;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    night.fillStyle='#000';night.fillRect(0,0,w,h);
    // Scatter stars right to the edges, with smaller ones near the distant glow.
    const total=Math.min(3400,Math.round(w*h/410)+460);
    for(let i=0;i<total;i++){
      const x=random()*w, y=h*(i%3===0?.31-.26*x/w+(random()+random()-1)*.16:random());
      const s=random()**5,deep=easeBetween(y/h,horizon-.11,horizon+.23);
      night.globalAlpha=(.19+random()*.68)*(.75+s*.25)*(1-.51*deep);
      night.fillStyle=i%5===0?'#ffebd4':i%3===0?'#acd6eb':'#e6efff';
      night.beginPath();night.arc(x,y,.27+.68*s,0,twoPi);night.fill();
      if(s>.93&&i%3===1){
        glow(night,x,y,5+random()*4,'#a6d9ff55');
        star(night,x,y,1.4+random()*2.6);
      }
    }
    night.globalAlpha=1;
    for(let i=0;i<total*.39;i++){
      const x=w*random(),y=h*(horizon+.045+(random()+random()-1)*.083);
      night.globalAlpha=.1+random()*.3;
      night.fillStyle=i%4===0?'#ffdae1':'#bed7fb';
      night.beginPath();night.arc(x,y,.19+random()*.37,0,twoPi);night.fill();
    }
    night.globalAlpha=1;skyPhase=-1;
  }
  function aurora(t){
    if(still&&skyPhase>=0)return;
    skyPhase=still?0:t;
    const seconds=skyPhase,sw=sky.width,sh=sky.height;
    const ratio=h>=w?.76:1,base=sh*horizon;
    a.clearRect(0,0,sw,sh);a.globalCompositeOperation='lighter';
    // Long veils converging toward the horizon, with a soft edge and fine vertical rays.
    for(let band=0;band<3;band++){
      const brush=a.createLinearGradient(0,-1,0,.17);
      const rgb=band===0?'121,157,251':band===1?'80,229,204':'138,248,215';
      const alpha=band===0?[0,.10,.26,.50,.29,0]:[0,.07,.25,.68,.48,0];
      [0,.38,.68,.835,.865,1].forEach((stop,k)=>brush.addColorStop(stop,'rgba('+rgb+','+alpha[k]+')'));
      a.fillStyle=brush;
      const phase=band*2.31+.15*seconds;
      for(let i=-12;i<=sw+15;i++){
        const u=i/sw;
        const fold=sin(u*10.6+.63*sin(phase)+band*1.4)+.44*sin(u*19.5-phase)+.20*sin(u*34+phase);
        const wave=(band===0?-.092:band===1?-.046:-.007)+fold*(band===1?.032:.020)+.026*cos(u*6.28+phase*.52);
        const y=base+sh*ratio*wave;
        const broad=noise(9*u+band*13+seconds*.042);
        const fine=noise(143*u+band*43-seconds*.19);
        const silk=noise(357*u+band*17+seconds*.34);
        const len=sh*(.18+.18*broad+.06*fine)*ratio;
        const fade=.26+.74*easeBetween(Math.abs(u-.5),.025,.32);
        a.globalAlpha=(band===0?.51:band===1?.80:.41)*fade*(.41+.85*broad)*(.39+.61*fine+.22*silk);
        a.setTransform(1,0,((.5-u)*.52+sin(u*6+phase)*.075)*len,len,i,y);
        a.fillRect(0,-1,1.23,1.17);
      }
      a.resetTransform();
    }
    a.globalAlpha=1;a.globalCompositeOperation='source-over';
  }
  function burst(x,y,n=65,power=1){
    if(still)return;
    const t=performance.now()/1000;
    for(let i=0;i<n;i++){
      const ang=rand()*tau, speed=(rand()*200+14)*power;
      particles.push({x,y,u:cos(ang)*speed,v:sin(ang)*speed,s:rand()*4+1,l:rand()*.9+.5,t});
    }
    if(particles.length>700)particles.splice(0,particles.length-700);
  }
  function frame(t,mode,seconds,location,beat){
    if(still)t=0;
    if(skyPhase<0||((mode!=='opening'||seconds>11)&&mode!=='wish'&&t-last>.062)){aurora(t);last=t}
    c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
    if(location&&seconds>BLOOM)lake(c,t,seconds,location);
    if(location&&mode!=='gallery'&&mode!=='end')starlight(seconds,location,beat);
    if(mode==='opening'){
      sky.style.setProperty('--dawn',.58*easeBetween(seconds,11.1,OPENING_SECONDS));
      opening.draw(seconds,location);
    }else{
      opening.clear();
      if(mode==='wish')opening.waiting(t);
    }
    const n=Math.min(200,Math.max(85,w*.12));
    for(let i=0;i<n;i++){
      const [x,y,z,q]=seeds[i];const d=.30+z*z*1.22;
      const X=x*w+sin(y*12+t*.32)*17,Y=(y*(h+26)+t*(7+q*21))%(h+26)-10;
      c.globalAlpha=(.24+.53*(.5+.5*sin(i+t*1.6)))*(mode==='wish'?.35:mode==='opening'?.3+.7*easeBetween(seconds,10,14):1);
      if(i%13===0)star(c,x*w,y*h,1.5+3.8*q);
      else{c.fillStyle='#fff8fa';c.beginPath();c.arc(X,Y,d,0,tau);c.fill()}
    }
    if(mode==='opening'||mode==='wish')meteor=0;
    else if(!meteor||t-meteor>9){meteor=meteor?t:t+5;meteorX=w*(.42+rand()*.52)}
    const life=t-meteor;
    if(meteor&&!still&&life>=0&&life<1.4){
      const x=meteorX-life*240,y=life*118;
      c.globalAlpha=.8*sin(life/1.4*Math.PI);const trail=c.createLinearGradient(x,y,x+102,y-50);
      trail.addColorStop(0,'#ffefd3');trail.addColorStop(1,'transparent');c.strokeStyle=trail;c.beginPath();c.moveTo(x,y);c.lineTo(x+102,y-50);c.stroke();star(c,x,y,4)
    }
    particles=particles.filter(p=>t-p.t<p.l);
    for(const p of particles){
      const k=Math.max(0,t-p.t),f=(1-Math.exp(-k*2))* .6;
      c.globalAlpha=1-k/p.l;star(c,p.x+p.u*f,p.y+p.v*f+k*24,p.s*(1-k/p.l),p.s>4)
    }
    c.globalAlpha=1;
  }
  return {resize,burst,frame,memoryStar,makePhotoLight}
}
