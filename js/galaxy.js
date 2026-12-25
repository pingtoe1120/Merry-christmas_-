// All opening effects follow the same clock, including the Canvas fallback.
const OPENING_SECONDS=15, FIREWORK_END=13.18;
const FIRST_TAP=.72, SECOND_TAP=1.44, IMPACT=2.16, BLOOM=5.85, CLIMB=7.29;
const SHELLS=[9.63,9.98,10.49], FLASH=SHELLS[2], HEART_TIME=11.12;

// The last whorl stays unfinished while the first shells rise.
function treeGrowth(t){
  const climb=Math.min(1,Math.max(0,(t-CLIMB)/(9.23-CLIMB)));
  return .83*climb+.025*easeBetween(t,9.23,FLASH)+.18*easeBetween(t,FLASH,HEART_TIME+.12)
}
function easeBetween(t,lo,hi){
  const f=Math.min(1,Math.max(0,(t-lo)/(hi-lo)));
  return f*f*(3-2*f)
}
// The eye lifts out of the last reflection, then levels off for the flight.
function flightFocus(t){
  return .65-.244*easeBetween(t,IMPACT+.15,3.95)+.148*easeBetween(t,4.08,BLOOM);
}
function galaxyPose(w,h,treeHeight,treeY,seconds,spread,ending){
  const age=seconds-BLOOM,base=treeY+treeHeight*.501;
  const expansion=easeBetween(seconds,IMPACT+.08,IMPACT+1.51);
  const lift=easeBetween(seconds,IMPACT+.4,4.63),dive=easeBetween(seconds,3.89,BLOOM);
  const level=(1-spread)*(1-ending);
  if(age<0){
    const radius=Math.min(w*.52,h*.86)*(.047+.953*expansion)*(1+3.6*dive*dive);
    return {x:w*.5,y:h*flightFocus(seconds),rx:radius,ry:radius*(.194+.64*lift),
      light:level*easeBetween(seconds,IMPACT+.07,IMPACT+.8)*(1-easeBetween(seconds,4.93,BLOOM)),
      expansion,spin:lift*3.12+dive*2.32,age,settle:0,level,h};
  }
  const radius=Math.min(w*.69,treeHeight*1.17);
  // Each ember lands independently. The last wave releases it from the vortex.
  const settle=easeBetween(age,.54,1.64);
  const light=level*easeBetween(age,.09,.55)*(1-easeBetween(seconds,13.27,14.34));
  return {x:w*.5,y:base,rx:radius,ry:radius*(h>=w?.24:.154),light,
    expansion,spin:6.4+2.62*age,age,settle,level,h};
}

// A diffuse disc, clustered arms, and stray stars rotating at different speeds.
// Store the orbital coordinates once. Only the camera and time change each frame.
function createGalaxy(T,scene,mobile){
  const count=scene?(mobile?10500:25500):3100;
  const random=Math.random,pi2=Math.PI*2;
  const normal=()=>random()+random()+random()-1.5;
  const particles=new Float32Array(count*3),tints=new Float32Array(count*3);
  const palette=[[.94,.91,1],[1,.52,.71],[1,.94,.98],[1,.69,.83],[.67,.78,1]];
  for(let i=0;i<count;i++){
    const r=.015+random()**1.15,arm=i%3,field=i%5===0;
    const a=arm*pi2/3+6.44*Math.sqrt(r)+normal()*(.18+.405*r)+(field?random()*pi2:0);
    particles.set([r,a,normal()*(field?.24:.05)*(.46+r)],3*i);
    const col=field&&random()<.35?4:random()<.38?0:(i%4);
    tints.set(palette[col],3*i);
  }
  let points,uniforms;
  if(scene){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(particles,3));
    geo.setAttribute('coloring',new T.BufferAttribute(tints,3));
    uniforms={flight:{value:new T.Vector3()},phase:{value:0},extent:{value:new T.Vector2()},strength:{value:0},resolution:{value:1}};
    const material=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms,
      vertexShader:`
      attribute vec3 coloring;
      uniform float phase,strength,resolution;
      uniform vec2 extent;
      uniform vec3 flight;
      varying vec4 ink;
      varying float flare;
      void main(){
        float r=position.x;
        float seed=fract(position.y*92.15+r*456.12);
        float angle=position.y+.34*phase+.063*sin(.48*phase)/(.16+r);
        float density=1.;
        float lift=0.;
        float age=flight.x;
        float landing=.51+.7*seed;
        float down=max(0.,age-landing);
        float release=max(0.,age-(7.01+.79*fract(seed*514.2)));
        if(age>=0.){
          // Launch outward, fall to the plane, then corkscrew inward.
          float u=min(1.,age/landing);
          float flow=down-.22*(1.-exp(-down*4.55));
          float drift=exp(-1.48*flow);
          float swirl=fract(position.y*43.78);
          float breath=.075*sin(3.7*flow+r*6.28);
          float target=r*(.99+breath);
          float outward=.46+.72*swirl;
          r=mix(outward,target,1.-drift)*u*(1.82-.82*u);
          angle=position.y+.34*phase+drift*(swirl-.5)*2.2+1.98*(1.-drift)
                 +.68*sin(.87*flow+2.7*r)-2.65*release;
          lift=(1.-u)*(flight.y+u*(.32+1.22*seed)*flight.z)
               +.031*flight.z*sin(min(3.14159,down*15.))*drift;
          lift-=flight.z*release*release*(.51+.62*swirl);
          density=mix(.39,.86,smoothstep(.59,1.6,age))*(1.-smoothstep(.22,.61,release));
        }
        float x=cos(angle)*r;
        float y=sin(angle)*r;
        vec2 projected=vec2(x,y+position.z+lift);
        projected.x+=.065*y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(projected*extent,0.,1.);
        float shimmer=.69+.31*sin(seed*244.+phase*(1.7+seed*2.3));
        float fall=(1.-smoothstep(.74,1.07,r))*smoothstep(.014,.092,r);
        fall*=density;
        float s=fract(seed*453.46);
        s*=s;
        flare=step(.956,s);
        float alpha=(.33+.59*s)*fall*shimmer*strength;
        ink=vec4(mix(vec3(1.,.89,.98),coloring,smoothstep(.04,.53,r)),alpha);
        float size=mix(.93+1.67*s,6.+seed*3.,flare);
        // A small fraction of the stars give the arms a soft dust halo.
        if(s<.0023){
          size=16.+28.*r;
          ink.a=.036*strength*fall;
          ink.rgb=mix(vec3(1.,.44,.74),coloring,.54);
          flare=-1.;
        }
        gl_PointSize=max(1.,resolution*size);
      }`,
      fragmentShader:`
      varying vec4 ink;
      varying float flare;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float d=length(p);
        float ray=pow(max(0.,1.-min(p.x,p.y)*12.),2.)*pow(max(0.,1.-d),1.6);
        float opacity=mix(1.-smoothstep(.02,1.,d),exp(-4.8*d)+ray*1.16,flare);
        if(flare<0.)opacity=max(0.,exp(-d*d*4.7)-.01);
        gl_FragColor=vec4(ink.rgb,ink.a*opacity);
      }`
    });
    points=new T.Points(geo,material);points.frustumCulled=false;
    points.renderOrder=-1;scene.add(points);
  }
  const colors=['#f4edff','#ffabcb','#fff6fd','#ffc5de','#bdccff'];
  return function draw(ctx,g,t,dpr,scale,ox,oy,limit){
    // Keep the vortex on the intro clock, independent of the page load time.
    const phase=(g.age<0?t*.58:g.age*.58)+g.expansion*2.85+g.spin;
    const rise=g.y-g.h*.554;
    if(points){
      points.visible=g.light>.001;if(!points.visible)return;
      const amount=Math.min(count,Math.max(6600,Math.floor(limit*.46)));
      points.geometry.setDrawRange(0,amount);
      points.position.set((g.x-ox)/scale,(oy-g.y)/scale,-1.65);
      uniforms.flight.value.set(g.age,rise/g.ry,g.h/g.ry);
      uniforms.phase.value=phase;uniforms.extent.value.set(g.rx/scale,g.ry/scale);
      uniforms.resolution.value=dpr*Math.max(.86,Math.min(1.9,scale/450));
      uniforms.strength.value=g.light*(mobile?1.35:1.16)*Math.sqrt(count/amount);
    }else if(g.light>.001){
      for(let i=0;i<count;i++){
        let r=particles[3*i],a=particles[3*i+1]+.34*phase+.063*Math.sin(.48*phase)/(.16+r);
        let lift=0,alpha=1;
        if(g.age>=0){
          const seed=(i*.61803)%1,b=(i*.342719)%1,landing=.51+.7*seed;
          const u=Math.min(1,g.age/landing),down=Math.max(0,g.age-landing);
          const flow=down-.22*(1-Math.exp(-down*4.55)),drift=Math.exp(-1.48*flow);
          const drop=Math.max(0,g.age-7.01-.79*b);
          r=((.46+.72*b)*drift+(1-drift)*r*(.99+.075*Math.sin(3.7*flow+r*6.28)))*u*(1.82-.82*u);
          a+=drift*(b-.5)*2.2+1.98*(1-drift)+.68*Math.sin(.87*flow+2.7*r)-2.65*drop;
          lift=(1-u)*(rise+u*(.32+1.22*seed)*g.h)-g.h*drop*drop*(.51+.62*b);
          alpha=(.4+.6*g.settle)*(1-easeBetween(drop,.22,.61));
        }
        const s=i%19===0?2:1;
        ctx.globalAlpha=g.light*alpha*(1-easeBetween(r,.65,1.03))*(.62+.27*Math.sin(t+i));
        ctx.fillStyle=colors[i%5];
        ctx.fillRect(g.x+Math.cos(a)*r*g.rx,g.y-(Math.sin(a)*r+particles[3*i+2])*g.ry-lift,s,s);
      }
      ctx.globalAlpha=1;
    }
  }
}

// Static detail is painted once, offscreen. The camera, reflections and
// glitter then follow the same ground plane as the last turn of the tree.
function createWinterLake(haze,star){
  const make=(w,h)=>{
    const surface=document.createElement('canvas');
    surface.width=w;surface.height=h;return surface.getContext('2d');
  };
  let seed=2412;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ease=easeBetween;
  const ice=make(2200,360);
  ice.translate(1100,104);
  // Frost vanishes into the distance, without a hard line across the sky.
  haze(ice,0,36,1090,133,'#32436192');
  haze(ice,0,5,1062,54,'#ab8da24d');
  haze(ice,0,29,766,82,'#ad527564');
  haze(ice,0,10,557,42,'#efa8c785');
  haze(ice,0,3,404,18,'#35132df1');
  haze(ice,0,4,236,6,'#ffc5dc88');
  ice.globalCompositeOperation='lighter';
  for(let i=0;i<9500;i++){
    const x=(rand()+rand()-1)*1100, z=rand()**2, y=(188*z-31)*(1-.29*Math.abs(x)/1100);
    const weight=(1-Math.abs(x)/1100)*(1-z)*(.25+.75*ease(y,-30,3));
    const shine=rand()**6, inside=Math.abs(x)<364;
    ice.globalAlpha=(.05+shine*.51)*weight;
    ice.fillStyle=inside&&rand()<.75?'#ff8ab2':rand()<.5?'#98b6d3':'#ffede1';
    ice.fillRect(x,y,(.62+rand()**6*(6+z*31))*(.58+.83*z),.56+rand()*1.2);
  }
  // Fragmented vertical streaks from the lowest branches.
  for(let i=0;i<152;i++){
    const x=(rand()+rand()-1)*460,len=17+rand()**2*147,y=4+rand()*14;
    const dx=rand()*21;
    ice.globalAlpha=(.17+.7*rand())*(1-Math.abs(x)/475);
    haze(ice,x,y,3+dx,len,'#ff7caa43');
    for(let j=0;j<23;j++){
      const step=rand()**2;
      ice.globalAlpha=(1-step)*rand()*.48;
      ice.fillStyle=j%3?'#ffb5ca':'#fadfec';
      ice.fillRect(x+dx*(rand()-.5)-step*x*.045,y+step*len,1+rand()*10,.5+rand()*.91);
    }
  }
  const glitter=Array.from({length:98},()=>[rand()-.5,rand(),rand(),rand()]);
  function present(colors,gold,ht,flip,turn){
    const g=make(256,324);
    g.translate(128,307);g.scale(flip*2.08,2.08);g.transform(1,turn,0,1,0,0);
    function ramp(x,y,X,Y,inks){
      const m=g.createLinearGradient(x,y,X,Y);
      inks.forEach((c,i)=>m.addColorStop(i/(inks.length-1),c));
      return m;
    }
    function shape(ink,...xy){
      g.fillStyle=ink;g.beginPath();g.moveTo(xy[0],xy[1]);
      for(let j=2;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);
      g.closePath();g.fill();
    }
    const [top,lit,mid,shade]=colors;
    const band=gold?['#97613d','#ffdda5','#fff4ce','#c28758']:['#8e284f','#ffb7be','#ffecde','#c05d6f'];
    const front=ramp(-46,-ht,21,-3,[lit,mid,shade]);
    shape(front,-47,-ht,21,9-ht,21,0,-47,-9);
    shape(ramp(21,0,46,-ht,[shade,mid,shade]),21,0,47,-11,47,-ht-1,21,8-ht);
    shape(ramp(-21,0,-9,0,band),-21,-ht,-9,-ht,-9,-4,-21,-5.6);
    shape(ramp(31,0,37,0,band),31,-ht,37,-ht,37,-6.7,31,-4.2);
    // A projecting lid, a fine rim of light and the silk crossing its top.
    g.translate(0,-ht);
    shape('#220e234d',-47,8,21,17,47,6,47,11,21,22,-47,13);
    shape(ramp(-49,0,21,14,[top,lit,mid]),-49,-4,21,5,21,18,-49,9);
    shape(ramp(21,0,47,0,[mid,shade]),21,5,49,-7,49,6,21,18);
    shape(ramp(0,-16,0,4,[lit,top]),-49,-4,-21,-16,49,-7,21,5);
    shape('#fff1d7b5',-49,-4,21,4,49,-7,21,6,-49,-3);
    shape(ramp(-22,0,-8,0,band),-22,-1,-8,1,-8,14,-22,12);
    shape(ramp(31,0,38,0,band),31,1,38,-2,38,11,31,14);
    shape(band[1],-22,-1,6,-13,20,-11,-8,1);
    shape(band[2],-39,-8,-32,-11,38,-2,31,1);
    // Folded bow loops with a dark hollow and a rolled highlight.
    g.translate(-1,-7);
    for(let side of [-1,1]){
      g.save();g.scale(side,1);g.rotate(side*.082);
      shape(ramp(0,0,31,0,band),0,-2,10,-6,32,11,21,8,19,15);
      g.fillStyle=band[0];g.beginPath();
      g.moveTo(0,0);g.bezierCurveTo(23,-34,45,-14,24,-4);g.quadraticCurveTo(12,1,0,0);g.fill();
      g.lineWidth=5.8;g.strokeStyle=ramp(0,-21,21,0,band);
      g.beginPath();g.moveTo(1,-2);g.bezierCurveTo(31,-42,52,-3,5,-2);g.stroke();
      g.restore();
    }
    g.fillStyle=ramp(-6,-2,6,-4,band);g.beginPath();g.ellipse(0,-3,7,6,.2,0,Math.PI*2);g.fill();
    return g.canvas;
  }
  const ruby=['#ffccd7','#f27b99','#ad3556','#551635'];
  const cream=['#fff4e9','#ffdfd0','#e4afa3','#855465'];
  const pink=['#ffe4db','#ffb0c9','#cc748e','#903d65'];
  // Back to front, leaving the reflection and the lowest photos clear.
  const parcels=[
    [.681,-.011,.061,present(pink,true,62,1,-.08)],
    [-.646,-.008,.071,present(pink,true,80,-1,-.1)],
    [-.451,.006,.105,present(ruby,true,93,1,.018)],
    [.534,.014,.09,present(cream,false,90,-1,-.071)],
    [-.602,.021,.05,present(ruby,true,65,1,.046)],
    [.597,.032,.081,present(ruby,true,54,1,-.014)],
    [-.516,.036,.076,present(cream,false,57,-1,.052)],
    [.36,.047,.056,present(ruby,true,76,1,-.116)],
    [-.381,.053,.087,present(pink,false,49,-1,-.035)]
  ];
  return function lake(c,t,seconds,loc){
    const {ox,scale:s,disk}=loc;
    const {y,level}=disk;
    const early=ease(seconds,BLOOM+.46,BLOOM+1.38)*(1-ease(seconds,8,9));
    const dawn=ease(seconds,12.56,13.98);
    if(!level||(!dawn&&!early)||y-s*.15>disk.h)return;
    c.save();c.translate(ox,y-.011*s);
    c.globalAlpha=level*(.32*early+.87*dawn);
    c.drawImage(ice.canvas,-1.25*s,-104*s/880,2.5*s,360*s/880);
    for(let i=0;i<glitter.length;i++){
      const [a,b,z,u]=glitter[i];
      const pulse=.5+.5*Math.sin(2*t+97*z);
      c.globalAlpha=level*(.38*early+dawn)*(.12+.72*pulse**4);
      const x=a*s*1.81,Y=(b**2*.119-.008)*s;
      if(i%8===0)star(c,x,Y,(.0026+.0051*u)*s);
      else{c.fillStyle=u>.3?'#ffd3de':'#bad9ed';c.fillRect(x,Y,(.002+z*.021)*s,.52+.54*u)}
    }
    if(dawn){
      c.globalCompositeOperation='source-over';
      const spacing=Math.min(s,disk.x*1.37);
      for(let i=0;i<parcels.length;i++){
        const [a,b,width,img]=parcels[i];
        const delay=.36*i/(parcels.length-1);
        const k=ease(seconds,13.36+delay,14.35+delay)*level;
        if(!k)continue;
        const x=spacing*a,Y=s*b,size=width*spacing;
        c.save();c.translate(x,Y);
        c.globalAlpha=k;
        haze(c,0,0,size*2.3,size*.31,'#ffd4d44b');
        c.globalAlpha=.166*k;
        c.save();c.scale(1,-.63);
        c.drawImage(img,-size*.625,-size*1.5,size*1.25,size*1.58);c.restore();
        c.globalAlpha=k*.91;
        haze(c,0,0,size*1.18,size*.18,'#170919ed');
        haze(c,0,-size*.41,size*.94,size*.86,'#ff93b748');
        c.drawImage(img,-size*.625,-size*1.5,size*1.25,size*1.58);
        c.restore();
      }
    }
    c.restore();
  }
}
