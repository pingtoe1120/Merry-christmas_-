const FIREWORK_RAYS=[106,106,174], FIREWORK_SAMPLES=13;
// The first star, the three impacts and the fireworks are drawn on either
// side of the WebGL tree. Coordinates remain in landscape CSS pixels.
function createOpening(c,glow,haze,star){
  const sky=$('fireworks');
  let back;
  const tau=2*Math.PI,sin=Math.sin,cos=Math.cos,ease=easeBetween;
  const clamp01=u=>Math.max(0,Math.min(1,u));
  const white='#fffaff',rose='#ffacce',ice='#b9dfff';
  const dust=[white,ice,'#ffeef8','#ffbedc','#eddaff'];
  let w,h,span,size,small,ratio;
  let seed=41225;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const grains=Array.from({length:1200},()=>[random(),random(),random(),random()]);
  function resize(width,height){
    w=width;h=height;size=Math.min(w,h);span=Math.min(w,h*1.93);
    small=size<560||matchMedia('(any-pointer:coarse)').matches;
    ratio=Math.min(1.5,devicePixelRatio,2048/Math.max(w,h));
    if(back)resizeSky();
  }
  function resizeSky(){
    sky.width=w*ratio;sky.height=h*ratio;back.setTransform(ratio,0,0,ratio,0,0);
  }
  function line(g,x,y,x1,y1,color,width){
    g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  // Eight faceted rays. The glints move over the bevels as the star turns.
  function crystal(x,y,r,t,turn){
    c.save();c.translate(x,y);c.rotate(turn);
    glow(c,0,0,r*3.1,'#acbfff23');
    glow(c,0,0,r*1.26,'#d4e5ff62');
    haze(c,0,0,r*2.63,r*.022,'#f5daff99');
    haze(c,0,0,r*.022,r*2.2,'#deeaff80');
    c.globalCompositeOperation='source-over';
    for(let i=0;i<8;i++){
      const len=i%2?.54:i%4?.83:1;
      const beam=.68+.31*sin(t*2.56+2.39*i);
      c.save();c.scale(r,r);
      for(const side of [-1,1]){
        const metal=c.createLinearGradient(.06*side,-.09,0,-len);
        const highlight=side===1?beam:1-beam*.74;
        metal.addColorStop(0,'#ffffff');
        metal.addColorStop(.21,side<0?'#fcedff':'#d7e6ff');
        metal.addColorStop(.36+.32*highlight,side>0?'#8ea2c9':'#ffbadf');
        metal.addColorStop(.91,white);metal.addColorStop(1,'#ffffff3b');
        c.fillStyle=metal;c.beginPath();c.moveTo(0,0);
        c.lineTo(side*.089,-.215);c.lineTo(0,-len);c.closePath();c.fill();
      }
      line(c,0,-.12,0,-len*1.09,white,.011);
      c.restore();c.rotate(tau/8);
    }
    c.globalCompositeOperation='lighter';
    glow(c,0,0,r*.32,'#fff6ffae');
    star(c,0,0,r*.28);c.restore();
  }
  function waiting(t){
    const x=w*.5,y=h*.5,pulse=.5+.5*sin(t*2.35);
    const r=Math.max(32,size*.076)*(.92+.12*pulse);
    c.save();
    haze(c,x,y,r*5.3,r*3.65,'#949fea13');
    // A suspended arc of tiny crystals converges on the touch target.
    for(let i=0;i<192;i++){
      const [u,v,z,f]=grains[i],a=u*tau+t*(.17+f*.13);
      const d=r*(.76+2.33*v**2),px=d*cos(a),py=d*(.36*sin(a)-.28*cos(a));
      const b=r*(z-.5)*(.08+v*.61);
      c.globalAlpha=(.18+.72*(.5+.5*sin(7*i+t*2.4)))*(1-.66*v);
      if(i%19===0)star(c,x+px,y+py+b,.052*r+1);
      else{c.fillStyle=dust[i%5];c.fillRect(x+px,y+py+b,.62+1.28*f,.62+1.28*f)}
    }
    c.globalAlpha=.6+.4*pulse;
    haze(c,x,y,r*2.75,r*.17,'#f8ccff32');
    c.globalAlpha=1;
    crystal(x,y,r,t,.035*sin(t*1.6));
    c.restore();
  }
  // Follow the three contact points. The last descent continues below the surface.
  const hops=[[0,0,.5],[FIRST_TAP,-.168,.63],[SECOND_TAP,.114,.565],[IMPACT,0,.65]];
  function path(t){
    const n=t<FIRST_TAP?0:t<SECOND_TAP?1:2;
    const [ta,xa,ya]=hops[n],[tb,xb,yb]=hops[n+1],u=clamp01((t-ta)/(tb-ta));
    return [w*.5+span*(xa+(xb-xa)*u),h*(ya+(yb-ya)*u-[.18,.29,.215][n]*4*u*(1-u)+Math.max(0,t-IMPACT)*.88)];
  }
  // Prepaint the sloping faces of one wave. Angular gaps, a dark trough
  // and offset highlights break up the reflection as the crests separate.
  function waveTexture(warm){
    const tex=document.createElement('canvas');tex.width=768;tex.height=384;
    const g=tex.getContext('2d');
    g.translate(384,192);g.scale(354,177);
    const ink=warm?'255,133,184':'131,192,237';
    const grad=g.createRadialGradient(0,0,.64,0,0,1.035);
    for(const [p,a] of [[0,0],[.34,.1],[.52,.02],[.71,.3],[.78,.02],[.89,.67],[.94,.09],[1,0]])
      grad.addColorStop(p,'rgba('+ink+','+a+')');
    g.fillStyle=grad;g.fillRect(-1.05,-1.05,2.1,2.1);
    for(let i=0;i<310;i++){
      const [a,b,z,q]=grains[i],angle=a*tau;
      const r=.986-.28*b**3+.009*sin(angle*9)+.01*cos(angle*5);
      g.beginPath();g.arc(0,0,r,angle,angle+.035+q**2*.34);
      g.globalAlpha=(.08+z*.69)*(1-b*.7);
      g.strokeStyle=i%3?warm?'#ffd8be':'#bbdef7':warm?'#fa84bd':'#b8adf2';
      g.lineWidth=.002+.011*z*z;g.stroke();
    }
    return tex;
  }
  const waves=[waveTexture(false),waveTexture(true)];
  function ripple(t,n){
    const [at,offset,row]=hops[n],age=t-at,final=n===3;
    if(age<0||age>(final?1.43:.85))return;
    const strength=1-ease(age,final?.23:.19,final?1.17:.83);
    const push=final?ease(age,.1,1.42):0;
    const x=w*.5+span*offset,y=h*(row+push*.38);
    const warm=n>1,unit=size*(final?1.36:.88);
    c.save();c.translate(x,y);c.globalAlpha=strength;
    const d=unit*(.071+.44*age);
    haze(c,0,0,d*1.34,d*.33,warm?'#ff7bba42':'#89bafb45');
    haze(c,0,0,d*.18,d*.36,warm?'#ffc0c85b':'#b4d8ff73');
    for(let j=0;j<4;j++){
      const u=age-j*.097;
      if(u<=0)break;
      const r=unit*(.017+.46*Math.log1p(u*2.7))*(1+1.05*push);
      const ry=r*(.203+.06*push);
      c.globalAlpha=strength*(1-j*.205)*(1-.64*push)*ease(u,0,.091);
      c.save();c.scale(1,ry/r);c.rotate(.36*u+j*1.91);
      c.drawImage(waves[+warm],-r*1.08,-r*1.08,r*2.16,r*2.16);c.restore();
    }
    // Reflected shards and a crown of droplets returning under gravity.
    for(let i=0;i<(small?114:182);i++){
      const [q,b,z,f]=grains[i],a=tau*q;
      const u=age/(.28+.49*b);
      if(u>=1)continue;
      const r=unit*(.016+(.076+.16*z)*u);
      const px=r*cos(a),py=.205*r*sin(a)-unit*(.02+.116*f*b)*4*u*(1-u);
      c.globalAlpha=strength*(.33+.61*f)*(1-ease(u,.7,1));
      c.fillStyle=i%3?(warm?'#ffaccc':'#ace0fc'):'#fff2f7';
      const k=.43+1.35*z;
      c.fillRect(px,py,k,k*(1+.93*Math.abs(1-2*u)));
      if(i%6===0){
        c.globalAlpha*=.48;
        c.fillRect(px-k*3,.205*r*sin(a)+unit*.023*u*f,k*(2+f*7),.85);
      }
    }
    c.restore();
  }
  function jump(t){
    for(let n=1;n<=3;n++)ripple(t,n);
    if(t>IMPACT+.54)return;
    c.save();
    const fade=1-ease(t,IMPACT+.055,IMPACT+.54);
    if(t>IMPACT){
      c.beginPath();c.rect(0,0,w,h*.65);c.clip();
    }
    let px,py;
    for(let j=0;j<=44;j++){
      const f=j/44,[x,y]=path(t-f*.415);
      if(t<f*.415)break;
      if(j){
        c.globalAlpha=fade*(1-f)**1.7;
        line(c,px,py,x,y,white,.45+size*.0023*(1-f));
        line(c,px,py,x,y,'#ff96cd40',size*.011*(1-f)+.2);
      }
      px=x;py=y;
    }
    for(let i=0;i<(small?198:318);i++){
      const [f,b,u,z]=grains[i],age=f*.48;
      if(t<age)continue;
      const [ax,ay]=path(t-age),noise=size*(.009+f*.055);
      const x=ax+noise*(u-.5),y=ay+noise*(b-.5)+age*age*size*.072;
      c.globalAlpha=fade*(1-f)*(.45+.55*z);
      if(i%16===0)star(c,x,y,1.3+z*3);
      else{c.fillStyle=i%3?rose:white;c.fillRect(x,y,z*1.66+.5,z*1.66+.5)}
    }
    const [x,y]=path(t);
    const r=Math.max(17,size*.038)*(1+.80*(1-ease(t,0,.46))+.09*sin(t*9));
    if(t<IMPACT){
      // The specular reflection narrows as the crystal gets close to the water.
      for(let n=1;n<=3;n++){
        const [at,,row]=hops[n],lit=1-ease(Math.abs(t-at),.018,.263);
        if(!lit)continue;
        c.globalAlpha=lit;const dy=Math.max(0,h*row-y);
        haze(c,x,h*row+dy*.54,r*1.18,r*.63+dy*.35,n===1?'#b5d8ffa3':'#ffafc798');
        for(let i=0;i<26;i++){
          const [a,b,f,q]=grains[230+i];c.globalAlpha=lit*(.12+.64*b);
          c.fillStyle=n===1?'#cfe2ff':'#ffcde0';
          c.fillRect(x+(q-.63)*r,h*row+(dy*.91+r*.86)*a,r*.72*f,.6+q);
        }
      }
    }
    c.globalAlpha=fade;
    crystal(x,y,r,t,t*1.42);
    c.restore();
  }
  // A moving eye in a cloud of stars. The perspective divide gives nearby
  // sparks a longer exposure trail and leaves distant dust almost still.
  function crossing(t){
    if(t<3.42||t>BLOOM+.62)return;
    const u=clamp01((t-3.42)/2.48);
    const shine=ease(u,0,.32)*(1-ease(t,BLOOM-.12,BLOOM+.62));
    const zCam=2.66*u**2.6+.16*u;
    const speed=.025+.105*u*u;
    const x=w*.5;
    const y=h*flightFocus(t);
    c.save();
    for(let i=0;i<(small?658:1200);i++){
      const [a,b,f,q]=grains[i];
      const z=.14+b*3.65-zCam;
      if(z<.052||z>2.75)continue;
      const angle=a*tau+.44*u+f*.08;
      const rad=(.075+f*f*1.2)*size,dx=cos(angle)*rad,dy=sin(angle)*rad;
      const X=x+dx/z,Y=y+dy/z;
      if(X<0||X>w||Y<0||Y>h)continue;
      const bright=shine*(1-ease(z,.48,2.75))*(.36+.63*q);
      const k=Math.min(4.75,(.34+q*1.1)/z);
      c.globalAlpha=bright*.5;
      line(c,X,Y,x+dx/(z+speed),y+dy/(z+speed),dust[i%5],Math.max(.42,k*.41));
      c.globalAlpha=bright;
      if(i%16===0)star(c,X,Y,k*3.7);
      else if(k>1.65){
        c.beginPath();c.arc(X,Y,k*.46,0,tau);c.fillStyle=dust[i%5];c.fill();
        glow(c,X,Y,k*2.52,'#ffdeed62');
      }else{c.fillStyle=dust[i%5];c.fillRect(X-k*.5,Y-k*.5,k,k)}
    }
    c.globalAlpha=shine;
    glow(c,x,y,size*(.21+.15*u),'#ff8fc735');
    haze(c,x,y,size*.23,size*.005,'#fff3f692');
    star(c,x,y,size*(.017+.035*u**6));
    c.restore();
  }
  // Each shell has an outer chrysanthemum and a shorter, denser core.
  // A separate depth component controls foreshortening and brightness.
  const shells=SHELLS.map((time,index)=>{
    const main=index===2;
    const rays=Array.from({length:FIREWORK_RAYS[index]},(_,i)=>{
      const angle=tau*(i*.381966+random()*.003);
      const z=random()*1.86-.93,core=i%4===0;
      const v=Math.sqrt(1-z*z)*(.83+.25*random())*(core?.58:1);
      return {vx:v*cos(angle),vy:v*sin(angle),z,seed:random(),life:1.31+.95*random(),
        color:core?white:(index===0?random()<.72:random()<.4)?'#ffeaf5':random()<.52?'#ff93bb':'#ffc1da'};
    });
    return {time,main,rays,index}
  });
  function shell({time,main,rays,index},t,pull,batch){
    const age=t-time;
    if(age<-.56||age>2.62)return;
    const side=index===0?-1:index===1?1:0;
    const x=w*.5+side*span*(.318-pull*.042),y=h*((main?.298:index?.285:.345)+.06*pull);
    const radius=(main?1.03:.385)*size*(1-pull*.16);
    const unit=Math.max(.78,size/630);
    // On WebGL only the large soft halo uses the existing overlay.
    const g=batch?c:back;
    g.save();g.lineCap='round';
    if(age<.12){
      for(let i=0;i<84;i++){
        const [b,z,f]=grains[500+i],q=i/84;
        const k=Math.max(0,-age+q*.32+(f-.5)*.009);
        const X=x+size*((z-.5)*.044*q-side*k*.16),Y=y+size*(k*.57+k*k*1.03);
        g.globalAlpha=(1-q)*(.45+.54*b)*(1-ease(age,0,.12));
        if(i===0){glow(g,X,Y,unit*24,'#ffaecc8f');star(g,X,Y,unit*9)}
        else{g.fillStyle=i%4?white:rose;g.fillRect(X,Y,unit*1.2,unit*(1+2*f))}
      }
    }
    if(age<0){g.restore();return}
    g.globalAlpha=(1-ease(age,.03,1.48))*(main?.81:.56);
    glow(g,x,y,radius*(.39+ease(age,0,1)*.95),'#ff6eac66');
    g.globalAlpha=1-ease(age,.015,.36);
    glow(g,x,y,radius*.36,'#ffddf1da');
    haze(g,x,y,radius*.58,unit*3,'#fff0f9b0');
    star(g,x,y,unit*22);
    for(let i=0;i<rays.length;i++){
      const {vx,vy,z,life,seed,color}=rays[i];
      const local=age-.055*seed;
      if(local<=0||local>life)continue;
      const opacity=(1-ease(local,.51,life))*(.8+.19*z);
      if(opacity<.002)continue;
      const tail=.096+(.26+.33*seed)*ease(local,0,.81);
      const n=small?8:FIREWORK_SAMPLES;
      const width=unit*(main?1.51:1.32)*(.76+seed*.91);
      const ink=batch&&batch.color(color);
      let px,py;
      for(let k=0;k<=n;k++){
        const q=k/n,air=local-tail*q;
        if(air<=0)break;
        const r=radius*(1-Math.exp(-2.69*air))*(1+.14*z);
        const X=x+vx*r+size*.022*air*air;
        const Y=y+vy*r+size*.117*air*air;
        const shine=.73+.27*sin(96*seed+air*29+k*1.3);
        if(!k){
          const intensity=opacity*(.52+.48*shine);
          if(batch){
            const flare=i%8===0?7.04:i%5===0?4.5:0;
            batch.dot(X,Y,flare?width*flare:width*1.67,batch.white,intensity,flare?1:0);
          }else{
            g.globalAlpha=intensity;
            if(i%8===0)star(g,X,Y,width*3.52);
            else if(i%5===0){
              glow(g,X,Y,unit*6,'#ffabd389');star(g,X,Y,width*2.25);
            }
            else{g.fillStyle=white;g.fillRect(X-width*.68,Y-width*.68,width*1.36,width*1.36)}
          }
        }else{
          const alpha=opacity*(1-q*.87)*shine,thickness=width*(.99-.72*q);
          const [,f,b,u]=grains[(37*i+13*k)%1200],offset=size*q*.044;
          const flicker=opacity*(1-q*.48)*(.55+.45*cos(local*12+u*543))**2;
          const dx=X+offset*(f-.5),dy=Y+offset*(b-.41);
          if(batch){
            batch.line(px,py,X,Y,thickness,ink,alpha);
            batch.dot(dx,dy,unit*1.92,ink,flicker,0);
          }else{
            g.globalAlpha=alpha;
            line(g,px,py,X,Y,color,thickness);
            g.globalAlpha=flicker;
            g.fillStyle=color;g.fillRect(dx,dy,unit*1.55,unit*1.55);
          }
        }
        px=X;py=Y;
      }
    }
    g.restore();
  }
  function transition(t,location){
    if(t<SHELLS[0]-.57||t>FIREWORK_END){clear();return}
    const batch=location.sparks;
    if(!batch){
      if(!back){back=sky.getContext('2d');resizeSky()}
      sky.hidden=false;
      back.clearRect(0,0,w,h);back.globalCompositeOperation='lighter';
    }
    const pull=1-location.close;
    for(const s of shells)shell(s,t,pull,batch);
    const age=t-FLASH;
    if(age<0)return;
    const x=w*.5,y=h*(.31+pull*.14);
    const cover=ease(age,.02,.31)*(1-ease(age,.31,1.19));
    // This is translucent rose light with a bright local core. The black
    // corners and silhouettes stay visible through the camera move.
    c.save();c.globalCompositeOperation='source-over';
    c.globalAlpha=cover;
    haze(c,x,y,w*.72,h*.93,'#ffb6d896');
    glow(c,x,y,size*.51,'#fff3fac4');
    c.globalCompositeOperation='lighter';
    haze(c,x,y,span*.49,size*.007,'#fff7fc81');
    for(let i=0;i<(small?302:517);i++){
      const [a,b,f,q]=grains[i];
      const u=(age-.18*b)/(.77+1.67*f);
      if(u<=0||u>1)continue;
      const angle=a*tau+.087*u,dist=(.04+(1-(1-u)**3)*(.41+.81*q))*size;
      const X=x+cos(angle)*dist,Y=y+sin(angle)*dist+size*.61*u*u;
      if(X<0||Y<0||X>w||Y>h)continue;
      const d=size*(.0011+.007*q**4)*(.62+u);
      c.globalAlpha=ease(u,0,.13)*(1-ease(u,.27,1))*(.57+.4*cos(u*12+i));
      if(i%12===0)glow(c,X,Y,d*6,'#ffbdd994');
      else if(i%7===0)star(c,X,Y,d*3);
      else{c.fillStyle=dust[i%5];c.beginPath();c.arc(X,Y,d*.52,0,tau);c.fill()}
    }
    c.restore();
  }
  function clear(){if(!sky.hidden)sky.hidden=true}
  return {resize,waiting,clear,draw(t,location){
    if(t<IMPACT+1.44)jump(t);
    crossing(t);
    transition(t,location);
  }};
}

// Draw all three shells with a single indexed mesh and a single point cloud.
// Their original trajectories are shared with the Canvas fallback above.
// Buffer layout: CSS x, CSS y, opacity, red, green, blue, edge/size, radius/type.
function createShellBatch(T,scene){
  const bounds=new T.Vector2(),uniforms={bounds:{value:bounds}};
  const colors=new Map();
  let scale=1;
  function color(hex){
    if(!colors.has(hex)){
      const n=parseInt(hex.slice(1),16);
      colors.set(hex,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]);
    }
    return colors.get(hex);
  }
  const white=color('#fffaff');
  const capacity=FIREWORK_RAYS.reduce((a,b)=>a+b,0);
  function group(points){
    const count=capacity*(points?FIREWORK_SAMPLES+1:FIREWORK_SAMPLES*4);
    const data=new Float32Array(count*8);
    const buffer=new T.InterleavedBuffer(data,8).setUsage(T.DynamicDrawUsage);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
    geo.setAttribute('ink',new T.InterleavedBufferAttribute(buffer,3,3));
    geo.setAttribute('shape',new T.InterleavedBufferAttribute(buffer,2,6));
    if(!points){
      const indices=new Uint16Array(count/4*6);
      for(let j=0,i=0;j<count;j+=4,i+=6){
        indices[i]=j;indices[i+1]=j+1;indices[i+2]=j+2;
        indices[i+3]=j+2;indices[i+4]=j+1;indices[i+5]=j+3;
      }
      geo.setIndex(new T.BufferAttribute(indices,1));
    }
    // Offset in clip space so the close-up camera does not move the launches.
    const material=new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
      side:T.DoubleSide,forceSinglePass:true,
      defines:points?{SPARK_DOT:1}:{},
      vertexShader:`
        attribute vec3 ink;
        attribute vec2 shape;
        uniform vec2 bounds;
        varying vec4 paint;
        varying vec2 profile;
        void main(){
          vec2 p=(position.xy/bounds-.5)*vec2(2.,-2.);
          gl_Position=vec4(p,.95,1.);
          paint=vec4(ink,position.z);
          profile=shape;
          #ifdef SPARK_DOT
            gl_PointSize=shape.x;
          #endif
        }
      `,
      fragmentShader:`
        varying vec4 paint;
        varying vec2 profile;
        void main(){
          #ifdef SPARK_DOT
            vec2 p=abs(gl_PointCoord*2.-1.);
            float r=length(p);
            float strength=1.-smoothstep(.34,1.,r);
            if(profile.y>.5){
              float flare=1.-smoothstep(0.,1.,min(p.x,p.y)*6.+r);
              strength=1.65*flare+1.24*exp(-r*r*13.);
            }
          #else
            float strength=clamp((1.-abs(profile.x))*profile.y,0.,1.);
          #endif
          gl_FragColor=vec4(paint.rgb,paint.a*strength);
        }
      `
    });
    const object=points?new T.Points(geo,material):new T.Mesh(geo,material);
    object.renderOrder=points?-2:-3;object.frustumCulled=false;
    geo.setDrawRange(0,0);scene.add(object);
    let offset=0;
    function vertex(x,y,alpha,rgb,u,v){
      data[offset++]=x;data[offset++]=y;data[offset++]=alpha;
      data[offset++]=rgb[0];data[offset++]=rgb[1];data[offset++]=rgb[2];
      data[offset++]=u;data[offset++]=v;
    }
    function flush(){
      object.visible=offset>0;
      if(offset){
        geo.setDrawRange(0,offset/8*(points?1:1.5));
        buffer.needsUpdate=true;
      }
      offset=0;
    }
    return {vertex,flush};
  }
  const strokes=group(false),dust=group(true);
  function line(x,y,X,Y,width,rgb,alpha){
    if(Math.max(x,X)<-4||Math.min(x,X)>bounds.x+4||Math.max(y,Y)<-4||Math.min(y,Y)>bounds.y+4)return;
    // Give the edges half a pixel of coverage on both sides.
    const dx=X-x,dy=Y-y,r=.5*(width*scale+1);
    const k=r/(scale*Math.max(.01,Math.sqrt(dx*dx+dy*dy)));
    const a=-dy*k,b=dx*k;
    strokes.vertex(x+a,y+b,alpha,rgb,1,r);
    strokes.vertex(x-a,y-b,alpha,rgb,-1,r);
    strokes.vertex(X+a,Y+b,alpha,rgb,1,r);
    strokes.vertex(X-a,Y-b,alpha,rgb,-1,r);
  }
  function dot(x,y,d,rgb,alpha,kind){
    if(alpha<.002||x<-d||x>bounds.x+d||y<-d||y>bounds.y+d)return;
    dust.vertex(x,y,alpha,rgb,Math.max(1,d*scale),kind);
  }
  return {line,dot,color,white,
    begin(w,h,dpr){bounds.set(w,h);scale=dpr},
    flush(){strokes.flush();dust.flush()}
  };
}
