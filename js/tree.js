// Each stream shares an initial direction with a visible comet. The particles
// have their own speed and depth so that they separate before finding a branch.
function createPlume(count,mobile){
  const rays=[], velocity=new Float32Array(count*3);
  const n=mobile?64:92,random=Math.random;
  for(let i=0;i<n;i++){
    const a=(i+.8*random())*2*Math.PI/n;
    const z=random()*1.6-.8;
    const speed=(.62+.51*random())*Math.sqrt(1-z*z*.66);
    rays.push({x:Math.cos(a)*speed,y:Math.sin(a)*speed,z,glint:random(),delay:.075*random()});
  }
  for(let i=0;i<count;i++){
    const ray=rays[i%n],scatter=random()<.26;
    const width=scatter?.32:.012+random()**3*.044;
    const speed=.23+.79*Math.sqrt(random());
    const jitter=()=>(random()+random()-1)*width;
    velocity[3*i]=ray.x*speed+jitter();
    velocity[3*i+1]=ray.y*speed+jitter();
    velocity[3*i+2]=ray.z*speed+jitter();
  }
  return {rays,velocity}
}

// Positions in units of one tree height. The same trajectory is used for
// Canvas particles, comet trails, and the opening section of the vertex shader.
function plumePoint(x,y,z,age,extent,out){
  const reach=1-Math.exp(-4.25*age), depth=reach*z;
  const distance=reach/(1-.24*depth);
  out.x=extent[0]*(x+.23*age*z)*distance;
  out.y=extent[2]+extent[1]*(y*distance+age*(.14-.26*age));
  out.z=depth;
  return out;
}
// All dimensions below are fractions of the tree's height. A turn of the
// spiral spans a little more height as the branches grow wider near the base.
const CROWN=.509, TIP=.484, DROP=.951, SLOPE=.073, LEAN=.135;
function projectBranch(t,x,z){
  return TIP-DROP*t+LEAN*x*(1-easeBetween(t,.79,1.08))-SLOPE*z;
}
function edgeRadius(v){return .006+.442*v**.917}
function ribbonAngle(v){
  const turn=(Math.sqrt(.625**2+1.5*v)-.625)/.75;
  return 5.54*2*Math.PI*turn+2.12;
}
function ribbonRadius(v){return edgeRadius(v)*.992+.005}
// One projection for the travelling light, the stars it leaves, and the frame centres.
function ribbonPoint(v,angle){
  const a=ribbonAngle(v)-angle,depth=Math.sin(a),r=ribbonRadius(v);
  const x=r*Math.cos(a);
  return {x,y:projectBranch(v,x,r*depth),depth}
}

// All positions are in units of one tree height. The same rotation projects the photos.
function createTree(host) {
  const T=window.THREE, mobile=matchMedia('(any-pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<540;
  let renderer,scene,camera,cloud,uniforms,ctx,cnv;
  const rand=Math.random, tau=2*Math.PI, sin=Math.sin,cos=Math.cos;
  const count=mobile?35200:69000;
  const {rays,velocity}=createPlume(count,mobile);
  let limit=count,w,h,dpr,scale,ox,oy;
  const xyz=[], colors=[], tags=[], space=[],heart=[];
  const palette=[[1,.64,.78],[1,.34,.52],[1,.94,.98],[1,.48,.66],[1,.72,.84]];
  function add(x,y,z,color,size,kind=0) {
    xyz.push(x,y,z);colors.push(...color);tags.push(size,rand(),kind);
    const a=rand()*tau,r=.12+rand()**.7*1.25;
    space.push(cos(a)*r,sin(a)*r*.72,rand()-.5);
    const t=rand()*tau, f=rand()**.34, edge=rand()<.26?1:f;
    heart.push(.421*sin(t)**3*edge,(13*cos(t)-5*cos(t*2)-2*cos(3*t)-cos(4*t))*.027*edge+.045,(rand()-.5)*.36*(1-edge*edge)**.5);
  }
  const blur=()=>rand()+rand()+rand()-1.5;
  // Each tier has its own azimuth, pitch and length. More branches grow at
  // the bottom so that the density stays consistent as the circumference grows.
  const boughs=[];
  for(let tier=0;tier<20;tier++){
    const v=.059+.881*(tier/19)**.95;
    const n=6+Math.round(24*v),turn=tau*(tier*.38197+rand()*.12);
    for(let i=0;i<n;i++){
      const level=v+blur()*(.018+.024*v);
      const azimuth=turn+tau*(i+.56*rand())/n;
      const reach=edgeRadius(level)*(.88+.155*rand());
      boughs.push([level,azimuth,reach,.67+.48*rand(),blur()*.15]);
    }
  }
  // Kinds 0/1 are fine snow and ribbon, 2/3 are their soft halos.
  // Kinds 4/5 are long pine needles and the silver tips that catch the light.
  function cubic(t,a,b,c,d){
    const u=1-t;
    return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
  }
  // 6–8 are heart dust, bloom and facets. They share the needles' shader,
  // the same projection, and the same reveal, scattering and finale paths.
  for(let i=0;i<count;i++){
    const u=rand(),v=rand(),s=rand();
    if(u<.023){
      // Separate curves for shoulder and point distribute the grains evenly.
      // The lower point overlaps the two highest sprays of the tree.
      const shoulder=v<.47,t=shoulder?v/.47:(v-.47)/.53;
      const edge=rand()<.39,d=edge?.81+.19*rand():Math.sqrt(rand());
      const x=(shoulder?cubic(t,0,.32,.98,1):cubic(t,1,1,.31,0))*(s<.5?-1:1)*d*.063;
      const y=(shoulder?cubic(t,.38,1.41,1.16,.39):cubic(t,.39,-.17,-.61,-1))*d*.053;
      const z=(rand()-.5)*(.008+.038*Math.sqrt(1-d*d));
      const kind=u<.00185?7:u<.00241?8:6;
      const color=kind===7?[1,.26,.52]:kind===8?[1,.85,.96]:
        edge?[1,.72,.86]:[1,.32+.18*rand(),.57+.20*rand()];
      const size=kind===7?13+rand()*14:kind===8?1.88:rand()<.042?8+rand()*4:1.19+rand()*1.38;
      add(x+blur()*.005,CROWN+y+blur()*.0048,z,color,size,kind);
      continue;
    }
    if(u<.034){
      const t=.021+.105*v,a=tau*rand();
      const r=(.014+.38*t)*(.22+rand()*.79);
      add(r*cos(a),TIP-t+blur()*.016,r*sin(a),palette[i%5],1.16+rand()*1.51,s<.16?4:0);
      continue;
    }
    if(u<.038){
      const side=s<.5?-1:1;
      const x=side*(.003+v*.035)+blur()*.007;
      const y=TIP-.065+.042*v+blur()*.012;
      add(x,y,blur()*.027,[1,.59,.78],1.21+rand()*1.15,i%5?4:5);
      continue;
    }
    if(u<.138){
      const t=.035+.945*v**.61,a=ribbonAngle(t);
      const width=(.49+.51*t)*(.008+rand()**3*.025);
      const r=ribbonRadius(t)+width*blur(),y=TIP-DROP*t+width*blur();
      const halo=u<.054;
      const color=halo?[1,.22,.44]:s<.35?[1,.73,.85]:s<.68?[1,.42,.64]:[1,.21,.47];
      add(r*cos(a),y,r*sin(a),color,halo?23+rand()*24:1.04+rand()**3*2.9,halo?2:1);
      continue;
    }
    if(u<.394){
      // An inner canopy of fine rose particles fills the spaces between whorls.
      const t=.009+.989*v**.536,a=tau*rand();
      const r=edgeRadius(t)*(.10+.81*Math.sqrt(rand()));
      const halo=u<.225;
      add(r*cos(a),TIP-DROP*t+blur()*.017,r*sin(a),
        halo?[.93,.27,.48]:[1,.41+s*.29,.54+s*.24],halo?27+24*rand():1.15+2.68*s**3,halo?3:0);
      continue;
    }
    const [level,angle,len,bend,skew]=boughs[Math.floor(rand()*boughs.length)];
    const f=.14+.91*Math.sqrt(v), tip=Math.min(1,f);
    // Short pairs of side shoots split off the stem and curve up at the ends.
    const twig=Math.floor(f*12),side=(s-.5)*2;
    const spread=(.013+.030*level)*Math.sqrt(1.13-tip);
    const lateral=side*spread;
    const a=angle+skew*f+.037*sin(twig*2.4+angle);
    const r=f*len+blur()*(.012+.015*level);
    const x=r*cos(a)-lateral*sin(a),z=r*sin(a)+lateral*cos(a);
    const droop=(.031+.073*level)*bend*(f-.53)-(.008+.019*level)*tip**7;
    const t=level+droop-Math.abs(lateral)*.54+blur()*(.016+.026*level);
    const y=TIP-DROP*t;
    const chance=rand();
    const kind=f>.68&&chance<.016?5:chance<.236?4:0;
    const color=kind===5?[1,.83,.94]:kind===4?[1,.50+.35*v,.69+.24*v]:palette[Math.floor(rand()*palette.length)];
    const size=kind===5?1.91+rand()*1.82:kind===4?1.13+rand()*1.48:rand()<.049?8+rand()**2*10:1.02+rand()**3.3*2.83;
    add(x,y,z,color,size,kind);
  }
  if(T)try{
    renderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'high-performance'});
    host.append(renderer.domElement);
    scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);camera.position.z=6;
    const geo=new T.BufferGeometry();
    for(const [key,data] of Object.entries({position:xyz,tint:colors,props:tags,wild:space,love:heart,launch:velocity}))geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    uniforms=Object.fromEntries(['time','pixel','angle','birth','scatter','ending','aspect','beat','intensity','age','extent','wave','growth'].map(k=>[k,{value:0}]));
    const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float time,pixel,angle,birth,scatter,ending,aspect,beat,intensity;
        uniform float age,wave,growth;
        uniform vec3 extent;
        attribute vec3 tint,props,wild,love,launch;
        varying vec4 paint;varying float flare;varying vec2 needle;
        void main(){
          float seed=props.y;
          bool crown=props.z>5.5;
          // A small yaw reveals the thickness without ever turning edge-on.
          float a=crown?.38*sin(angle):angle;
          vec3 p=position;
          p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
          float v=(${TIP}-p.y)/${DROP};
          float lean=props.z>.5&&props.z<2.5?${LEAN}*(1.-smoothstep(.79,1.08,v)):.018;
          p.y+=p.x*lean-p.z*${SLOPE};
          float height=clamp(1.-v,0.,1.);
          bool ribbon=props.z>.5&&props.z<2.5;
          float k=1.,opacity=1.,spark=0.;
          if(crown){
            float h=clamp((p.y-${CROWN}+.053)/.106,0.,1.);
            float sprout=${HEART_TIME}+.42*h+.075*seed;
            k=smoothstep(sprout,sprout+.36,birth);
            opacity=k;
            p.xz*=.15+.85*k;
            p.y=mix(${CROWN}-.053,p.y,k);
          }else if(growth<1.03){
            if(ribbon){
              k=smoothstep(-.052,.024,growth-height-seed*.012);
              opacity=k;
              p.xz*=1.+.045*(1.-k);
              p.y-=.016*(1.-k);
            }else{
              // The floor catches the first sparks, the upper boughs the last.
              float t=max(0.,age-.079*seed);
              float start=.25+height*1.34+seed*.51;
              k=smoothstep(start,start+1.21+.13*height,t);
              if(k<1.){
                float reach=1.-exp(-4.25*t);
                float z=reach*launch.z;
                float travel=reach/(1.-.24*z);
                vec3 flight=vec3(extent.x*(launch.x+.23*t*launch.z)*travel,
                  extent.z+extent.y*(launch.y*travel+t*(.14-.26*t)),z);
                float curl=sin(3.141593*k)*(1.05+.36*seed);
                float ca=cos(curl),sa=sin(curl);
                flight.xz=mat2(ca,-sa,sa,ca)*flight.xz;
                p=mix(flight,p,k);
                p.y+=sin(k*3.141593)*(.08+.18*wild.z);
                opacity=smoothstep(0.,.14,t)*mix(.87,1.,k);
                spark=smoothstep(.65,.91,k)*(1.-smoothstep(.91,1.,k));
              }
              float bud=smoothstep(-.081,.028,growth-height+.035*seed);
              opacity*=mix(1.,bud,k*k);
            }
          }
          // A downward pulse lights individual needles and the helical garland.
          if(wave>=0.&&wave<1.1){
            float delta=abs(v-wave);
            spark+=(1.-smoothstep(.005,ribbon?.085:.062,delta))*(ribbon?1.:.25+.72*seed);
          }
          vec3 st=wild; st.x*=aspect;
          st.xy+=vec2(sin(time*.38+seed*7.),cos(time*.41+seed*11.))*.043;
          p=mix(p,st,scatter);
          float beatHeart=1.+.05*pow(max(0.,sin(time*3.6)),5.);
          vec3 hp=love*beatHeart;
          hp.x+=sin(time*.8)*love.z*.55;
          p=mix(p,hp,ending);
          float sparkle=.65+.35*sin(time*(1.5+seed*4.)+seed*217.);
          float depth=p.z/max(.022,length(p.xz));
          float front=smoothstep(-.48,.56,depth);
          float fade=.28+.72*smoothstep(-.92,.32,depth);
          bool halo=(props.z>1.5&&props.z<3.5)||props.z==7.;
          bool sprig=(props.z>3.5&&props.z<5.5)||props.z==8.;
          bool crystal=props.z>4.5;
          float alpha=.54*fade*(.35+sparkle*.86);
          if(ribbon){
            alpha=(.03+.97*front)*(halo?.057:.87)*(.64+sparkle*.51);
          }else if(halo){
            alpha=.038*fade;
          }else if(sprig){
            alpha=fade*(crystal?.95:.36)*(.42+sparkle*.80);
          }else if(props.x>7.){
            alpha*=.88;
          }
          float rim=1.-smoothstep(.025,.49,abs(depth));
          if(ribbon)alpha*=1.-rim*.60*k;
          else alpha*=1.-rim*.17*k;
          alpha*=mix(.43,1.,smoothstep(.02,.40,v));
          float reveal=1.-smoothstep(.02,.76,scatter);
          if(crown){
            alpha=(halo?.086:crystal?.95:.83)*(.55+.62*sparkle)*(.62+.38*front);
          }
          if(halo)alpha*=reveal*opacity;
          alpha*=opacity*(1.+spark*1.10);
          alpha*=mix(1.,.53,scatter)*mix(1.,1.28,ending)*(1.+beat*.26);
          vec3 hue=mix(tint,vec3(1.,.39+.33*seed,.55+.28*seed),ending);
          vec3 ember=mix(vec3(.87,.88,1.),vec3(1.,.40,.65),smoothstep(-.35,.5,launch.z));
          hue=mix(ember,hue,k);
          hue=mix(hue,vec3(1.,.88,.97),spark*.81);
          paint=vec4(hue,alpha*intensity);
          flare=halo?-1.:step(7.,props.x);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          float diameter=props.x*pixel;
          if(halo)diameter*=mix(.54,1.,k)*reveal;
          else diameter*=(.76+sparkle*.43)*mix(1.06,1.,k)*(1.+.35*spark)*mix(1.,.8,ending);
          needle=vec2(0.);
          // Project the local branch direction so glints turn with the tree.
          if(sprig&&k>.80&&scatter<.35&&ending<.10){
            float radial=p.x/max(.022,length(p.xz));
            float dx=radial+(.78*sin(seed*53.))*depth;
            float dy=(seed-.60)*1.19+.19*depth;
            float extend=smoothstep(.80,1.,k)*(1.-smoothstep(.0,.35,scatter));
            needle=normalize(vec2(dx,dy+.001));
            diameter*=1.+extend*(crystal?6.4:4.7)*(.49+.54*min(1.,abs(dx)))*(.56+.48*v);
            flare=crystal?3.:2.;
          }
          gl_PointSize=max(1.,diameter);
        }`,
      fragmentShader:`
        varying vec4 paint;varying float flare;varying vec2 needle;
        void main(){
          vec2 q=gl_PointCoord*2.-1.,p=abs(q);
          float d=length(p),value;
          if(flare>1.5){
            float u=abs(dot(q,needle)),v=abs(dot(q,vec2(needle.y,-needle.x)));
            if(flare>2.5){
              float sliver=1.-smoothstep(.04,1.,u+v*4.9);
              value=2.14*sliver+.38*exp(-d*d*4.);
            }else{
              value=(1.-smoothstep(.015,.16,v))*(1.-smoothstep(.32,1.,u));
            }
          }else if(flare<0.){
            value=max(0.,exp(-5.7*d*d)-.0034);
          }else{
            float star=pow(max(0.,1.-min(p.x,p.y)*15.),3.)*pow(max(0.,1.-d),2.);
            value=mix(1.-smoothstep(.08,1.,d),exp(-d*4.)+star*1.85,flare);
          }
          gl_FragColor=vec4(paint.rgb,value*paint.a);
        }`});
    cloud=new T.Points(geo,mat);cloud.frustumCulled=false;scene.add(cloud);
  }catch(e){renderer=null;host.replaceChildren()}
  const halos=[];
  if(!renderer){
    // Reuse two small radial sprites on devices without a WebGL renderer.
    for(const rgb of ['255,64,135','255,85,139']){
      const image=document.createElement('canvas');image.width=image.height=64;
      const g=image.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
      for(const [offset,a] of [[0,1],[.33,.54],[.65,.089],[1,0]]){
        grad.addColorStop(offset,'rgba('+rgb+','+a+')');
      }
      g.fillStyle=grad;g.fillRect(0,0,64,64);halos.push(image);
    }
    cnv=document.createElement('canvas');host.append(cnv);ctx=cnv.getContext('2d');
  }
  const galaxy=createGalaxy(T,renderer?scene:null,mobile);
  // The two batches share the tree camera's canvas and are filled by
  // the opening effects during this frame, before the scene is presented.
  const sparks=renderer?createShellBatch(T,scene):null;
  if(renderer)renderer.compile(scene,camera);
  function resize(W,H){
    w=W;h=H;dpr=Math.min(devicePixelRatio,mobile?1.45:1.75);
    if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)}
    else{cnv.width=w*dpr;cnv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  }
  function render(t,angle,birth,spread,end,zoom,beat,light){
    const tall=h>=w;
    const seconds=birth*OPENING_SECONDS,growth=treeGrowth(seconds);
    // Ride up with the garland. At the peak of the central shell the focus
    // moves from the last bough into a wide shot of the entire tree.
    const pullback=easeBetween(seconds,FLASH-.05,12.36);
    const close=easeBetween(seconds,CLIMB,9.06)*(1-pullback);
    // Finish the pullback closer to the tree. Keep the original framing for the album and finale.
    const reveal=pullback*(1-spread);
    const framing=1+(tall?.15:.25)*reveal;
    const base=Math.min(h*(tall?.54:.678),w*1.01)*zoom;
    const anchor=Math.max(h*(tall?.516:.483),base*framing*.57+h*.021);
    const approach=close*(tall?.63:1.01);
    scale=base*(framing+approach);
    // Keep the previous photo size at every camera distance and pinch zoom.
    const photoScale=base*(1+(tall?.135:.19)*reveal+approach);
    oy=anchor+(h*.37+scale*(growth-.49)*DROP-anchor)*close;
    ox=w*.5;
    const disk=galaxyPose(w,h,scale,oy,seconds,spread,end);
    const orbitTime=reduced?0:t;
    // Foreshorten the orbit so the front edge stays above the bottom of the screen.
    if(!tall){
      disk.y-=.014*scale*reveal;
      disk.ry/=framing**4;
    }
    const age=seconds-BLOOM;
    const extent=[Math.min(w*.55,h*1.19)/scale,h*.535/scale,(oy-.554*h)/scale];
    const co=cos(angle),si=sin(angle);
    if(renderer){
      const d=scale;
      camera.left=-ox/d;camera.right=(w-ox)/d;camera.top=oy/d;camera.bottom=(oy-h)/d;camera.updateProjectionMatrix();
      galaxy(null,disk,orbitTime,dpr,scale,ox,oy,limit);
      const vals={age,growth,extent,wave:light,time:t,pixel:Math.max(mobile?.7:.78,d/475)*dpr,angle,birth:seconds,scatter:spread,ending:end,aspect:w/h,beat,intensity:(mobile?1.04:1.21)*Math.min(1.78,Math.sqrt(40000/limit))};
      for(const k in vals)uniforms[k].value=vals[k];
      cloud.visible=age>=0;cloud.geometry.setDrawRange(0,limit);
      sparks.begin(w,h,dpr);
    }else{
      ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
      galaxy(ctx,disk,orbitTime,dpr,scale,ox,oy,limit);
      const ink=['#ffd9f2','#ffbdd9','#ffd0e3','#fff4fe'];
      const out={};
      const yaw=.38*sin(angle),cs=cos(yaw),sn=sin(yaw);
      for(let j=0;age>=0&&j<Math.min(18500,limit)*3;j+=3){
        const kind=tags[j+2],crown=kind>=6,halo=kind===2||kind===3||kind===7;
        const seed=tags[j+1],v=xyz[j+1],s=xyz[j]*(crown?cs:co)+xyz[j+2]*(crown?sn:si);
        if(halo&&(spread>.94||age<.26))continue;
        const level=Math.min(1,Math.max(0,1-(TIP-v)/DROP)), ribbon=kind===1||kind===2;
        const z=xyz[j+2]*(crown?cs:co)-xyz[j]*(crown?sn:si);
        let x=s,y=ribbon?projectBranch((TIP-v)/DROP,s,z):v+s*.018-SLOPE*z,alpha=1,k=1,lightUp=0;
        if(crown){
          const delay=HEART_TIME+.42*Math.min(1,Math.max(0,(v-CROWN+.053)/.106))+.075*seed;
          alpha=easeBetween(seconds,delay,delay+.36);if(!alpha)continue;
          x*=.15+.85*alpha;y=(CROWN-.053)*(1-alpha)+alpha*y;
        }else if(ribbon){
          const delay=level+seed*.012;
          alpha=easeBetween(growth,delay-.052,delay+.024);if(!alpha)continue;
        }else if(growth<1.03){
          const air=age-.079*seed;if(air<=0)continue;
          const from=.25+1.34*level+seed*.51;
          k=easeBetween(air,from,from+1.21+.13*level);
          if(k<1){
            plumePoint(velocity[j],velocity[j+1],velocity[j+2],air,extent,out);
            const bend=sin(k*Math.PI),curl=bend*(1.05+.36*seed);
            x=s*k+(out.x*cos(curl)+out.z*sin(curl))*(1-k);
            y=y*k+out.y*(1-k)+bend*(.08+.18*space[j+2]);
            alpha=easeBetween(air,0,.14);
          }
          alpha*=1-k*k*(1-easeBetween(growth-level+.035*seed,-.081,.028));
          if(!alpha)continue;
        }
        if(light>=0&&light<1.1)lightUp=1-easeBetween(Math.abs((TIP-v)/DROP-light),.005,.077);
        x+=(space[j]*w/h-x)*spread;y+=(space[j+1]-y)*spread;
        x+=(heart[j]*(1+.035*sin(t*4))-x)*end;y+=(heart[j+1]-y)*end;
        const depth=z/(.018+Math.hypot(s,z));
        alpha*=.26+.74*easeBetween(depth,-.65,.19);
        if(halo||ribbon)alpha*=.53+.47*easeBetween(Math.abs(depth),.05,.5);
        const px=ox+x*scale,py=oy-y*scale;
        if(halo){
          const span=tags[j]*Math.max(.6,scale/440);
          ctx.globalAlpha=alpha*(1-spread)*(ribbon?.21:.145)*(.48+.52*k);
          ctx.drawImage(halos[kind===3?1:0],px-span*.5,py-span*.5,span,span);
          continue;
        }
        const size=Math.min(3.35,tags[j]*.84)*(1+lightUp*.43)*Math.max(.8,scale/470);
        ctx.globalAlpha=Math.min(1,alpha*(ribbon?1.7:1.07)*(.49+.29*sin(seed*99+t*2))*(1+lightUp)*(1-.58*spread));
        const ember=velocity[j+2]>.05?'#ff9ebf':'#e4e1ff';
        ctx.fillStyle=end>.5?'#ff96b4':k<.55?ember:lightUp>.4?'#ffe6f5':ribbon?'#ff69b3':ink[j%4];
        if((kind===4||kind===5||kind===8)&&k>.92&&spread<.12){
          const len=size*(kind===5?3.7:2.48);
          ctx.save();ctx.translate(px,py);
          ctx.rotate(Math.atan2(seed-.57,s/Math.max(.02,Math.hypot(s,z))+.56*depth*sin(seed*53)));
          ctx.fillRect(-len,-.5,len*2,kind===5?1.7:.92);ctx.restore();
        }else if(tags[j]>7&&seed>.54){
          ctx.fillRect(px-size,py-.5,size*2,1);ctx.fillRect(px-.5,py-size,1,size*2);
        }else ctx.fillRect(px-size*.5,py-size*.5,size,size)
      }
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }
    return {scale,photoScale,ox,oy,disk,angle,age,extent,rays,light,mobile,growth,close,sparks}
  }
  function present(){
    if(!renderer)return;
    sparks.flush();
    renderer.render(scene,camera);
  }
  return {resize,render,present,reduce(){limit=Math.max(mobile?19500:30500,Math.floor(limit*.75))}}
}
