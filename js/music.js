function createMusic(button,notify){
  let ac,source,gain,analyser,bins,custom,buffer,active=false,muted=false,held=false;
  let intro=null,bed,delay,origin=0,introPlaying=false;
  const cue=IMPACT+.27;
  const localFile=location.protocol==='file:';
  if(GIFT.music){
    custom=new Audio();
    custom.loop=true;
    custom.preload='auto';
    custom.src=GIFT.music;
  }
  // The short effects track is independent of the looping soundtrack. Its
  // onsets use the same constants as the contact, launch and burst frames.
  function makeIntro(){
    const rate=24000,tau=2*Math.PI;
    const track=ac.createBuffer(2,Math.ceil(13.25*rate),rate);
    const left=track.getChannelData(0),right=track.getChannelData(1);
    function mix(i,sample,pan){
      left[i]+=sample*(1-pan);right[i]+=sample*(1+pan);
    }
    function tap(at,hz,pan){
      const start=Math.round(at*rate);
      for(let i=0;i<rate*1.86;i++){
        const t=i/rate,a=tau*t*hz;
        const strike=.047*(Math.random()*2-1)*Math.exp(-215*t);
        const bell=.30*Math.sin(a)*Math.exp(-3.85*t)+.091*Math.sin(2.009*a)*Math.exp(-7*t)+.047*Math.sin(3.91*a)*Math.exp(-15*t);
        const s=strike+bell*Math.min(1,t*425);
        mix(start+i,s,pan);
        mix(start+i+4224,s*.135,-pan);
        mix(start+i+8136,s*.054,pan);
      }
    }
    tap(FIRST_TAP,880,-.19);tap(SECOND_TAP,1046.502,.15);tap(IMPACT,1318.51,0);
    // A low dip and a little spray beneath the final chime.
    const splash=Math.round(IMPACT*rate);
    let water=0;
    for(let i=0;i<rate*.67;i++){
      const t=i/rate;
      water+=.16*(Math.random()*2-1-water);
      const bubble=.135*Math.sin(tau*(118*t+312*t*t))*Math.exp(-12*t);
      mix(splash+i,Math.min(1,t*100)*(bubble+.16*water*Math.exp(-6*t)),.18*Math.sin(18*t));
    }
    for(let j=0;j<SHELLS.length;j++){
      const start=Math.round(SHELLS[j]*rate);
      // A little more midrange keeps the impacts distinct on phone speakers.
      const power=j===SHELLS.length-1?1:.84,pan=[-.35,.35,0][j];
      let low=0,deep=0,crackle=0;
      for(let i=0;i<rate*2.49;i++){
        const t=i/rate,noise=Math.random()*2-1;
        low+=.13*(noise-low);deep+=.065*(low-deep);
        const thump=.105*Math.sin(tau*(52*t+3.4*(1-Math.exp(-12*t))))*Math.exp(-5*t);
        const boom=.58*deep*Math.exp(-3.63*t)+thump;
        if(t>.25&&Math.random()<.0023)crackle=Math.random()*.032;
        crackle*=.991;
        const flicker=(.051*low+noise*crackle)*Math.exp(-1.82*t);
        const snap=.17*low*Math.exp(-8*t);
        mix(start+i,power*Math.min(t*74,1)*.40*Math.tanh(4.4*(boom+flicker+snap)),pan);
      }
    }
    return track;
  }
  function finishIntro(){
    if(!introPlaying)return;
    introPlaying=false;
    intro.stop();intro.disconnect();intro=null;
    const now=ac.currentTime;
    const level=bed.gain.value;
    bed.gain.cancelScheduledValues(now);
    bed.gain.setValueAtTime(level,now);
    bed.gain.linearRampToValueAtTime(1,now+.22);
    if(now<origin+cue){
      // Skipping the chimes should immediately reveal the start of the song.
      if(delay)delay.delayTime.setValueAtTime(Math.max(0,now-origin),now);
      if(!custom){source.stop();source.disconnect();demo()}
    }
  }
  // Original 16-bar music box waltz with a soft echo, generated once at first play.
  function score(){
    const rate=24000, step=.40,len=16*6*step;
    const track=ac.createBuffer(1,Math.round(rate*len),rate), out=track.getChannelData(0);
    const notes=new Map();
    function chime(n,start,vol){
      if(!notes.has(n)){
        const f=440*2**((n-69)/12)*6.283185/rate;
        const key=new Float32Array(Math.round(rate*2.45));
        for(let i=0;i<key.length;i++){
          const a=i*f,env=Math.min(1,i/200)*Math.exp(-i/13200);
          key[i]=env*(Math.sin(a)+.28*Math.sin(a*2.002)+.12*env*Math.sin(a*4.01));
        }
        notes.set(n,key);
      }
      const at=Math.round(start*rate),key=notes.get(n);
      for(let i=0;i<key.length;i++){
        const s=vol*key[i];
        out[(at+i)%out.length]+=s;
        out[(at+i+11520)%out.length]+=s*.19;
      }
    }
    const chords=[[50,57,66],[47,54,62],[43,50,59],[45,52,61],[42,49,57],[47,54,62],[43,50,59],[45,52,61],
                  [50,57,66],[49,57,64],[47,54,62],[42,49,57],[43,50,59],[45,52,61],[50,57,66],[50,57,64]];
    const tune=[[78,0,76,74,0,69],[71,0,74,78],[79,0,78,76,74],[73,0,0,69,0,73],[76,0,78,81],[83,0,81,78,0,74],[71,0,74,76],[73,0,0,0,69,73],
                [74,0,78,81,0,86],[85,0,83,81],[78,0,76,74,0,71],[73,0,0,69],[71,0,74,79,0,78],[76,0,73,69,0,73],[74,0,0,78],[74]];
    chords.forEach((ch,b)=>{
      [0,1,2,1,2,1].forEach((v,i)=>chime(ch[v],(6*b+i)*step,.072));
      tune[b].forEach((n,i)=>{if(n)chime(n,(6*b+i)*step,.17)});
    });
    return track;
  }
  function display(){
    button.querySelector('use').setAttribute('href',active?'#sound':'#mute');
    button.setAttribute('aria-pressed',active);
    button.setAttribute('aria-label',active?'關閉音樂':'播放音樂');
  }
  function demo(when=0){
    buffer ||= score();
    source=ac.createBufferSource();source.buffer=buffer;source.loop=true;
    source.connect(bed);source.start(when);
  }
  function introMix(){
    const first=origin+SHELLS[0],last=origin+SHELLS[SHELLS.length-1];
    // Change only the music bus. The master volume and the chimes stay independent.
    bed.gain.setValueAtTime(0,origin);
    bed.gain.setValueAtTime(0,origin+cue);
    bed.gain.linearRampToValueAtTime(1,origin+cue+.36);
    bed.gain.setValueAtTime(1,first-.38);
    bed.gain.linearRampToValueAtTime(.55,first-.025);
    bed.gain.setValueAtTime(.55,last+.32);
    bed.gain.linearRampToValueAtTime(1,last+1.65);
  }
  // file:// audio cannot always be passed through a Web Audio media source.
  function playLocalTrack(waitForCue){
    custom.volume=0;
    function updateLevel(){
      if(!custom)return;
      if(waitForCue&&(!introPlaying||ac.currentTime>=origin+cue)){
        custom.currentTime=0;
        waitForCue=false;
      }
      custom.volume=waitForCue||!active?0:Math.min(1,bed.gain.value*Number($('volume').value)/100);
      requestAnimationFrame(updateLevel);
    }
    requestAnimationFrame(updateLevel);
  }
  function play(withIntro=false){
    if(active||held)return;
    try{
      if(!ac){
        ac=new(window.AudioContext||window.webkitAudioContext)();
        gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);
        analyser=ac.createAnalyser();analyser.fftSize=256;analyser.connect(gain);
        bins=new Uint8Array(analyser.frequencyBinCount);
        bed=ac.createGain();bed.connect(analyser);
        if(withIntro){
          intro=ac.createBufferSource();intro.buffer=makeIntro();
          intro.connect(analyser);
        }
        if(custom){
          if(localFile)playLocalTrack(withIntro);
          else{
            // Start streaming on the tap that unlocks iOS audio. Buffer just the
            // opening delay, so the first vocal isn't played under silent gain.
            source=ac.createMediaElementSource(custom);
            if(withIntro){
              delay=ac.createDelay(cue+.1);
              delay.delayTime.value=cue;
              source.connect(delay);delay.connect(bed);
            }else source.connect(bed);
          }
          custom.play().catch(err=>{
            if(err.name==='AbortError')return;
            custom=null;demo(introPlaying?origin+cue:0);
            notify('音樂無法讀取，改用八音盒旋律');
          });
        }else buffer=score();
        origin=ac.currentTime;
        if(withIntro){
          introPlaying=true;intro.start(origin);
          introMix();
        }
        if(!custom)demo(withIntro?origin+cue:0);
      }
      if(custom?.paused&&custom.readyState)custom.play().catch(()=>{});
      ac.resume().catch(()=>{active=false;display();notify('請再點一下喇叭播放音樂')});
      active=true;fade(Number($('volume').value)/100);display();
    }catch(e){notify('無法啟動音樂，請檢查瀏覽器音訊設定')}
  }
  function fade(value){
    gain.gain.cancelScheduledValues(ac.currentTime);
    gain.gain.setTargetAtTime(value,ac.currentTime,.13)
  }
  $('volume').oninput=e=>{const v=Number(e.target.value);if(!active&&v>0){muted=false;play()}if(active)fade(v/100)};
  button.onclick=()=>{muted=active;if(active){active=false;fade(0);display()}else{if(+$('volume').value===0)$('volume').value=65;play()}};
  // Holding the soundtrack never changes the chosen volume or the music switch.
  function sync(){
    if(!ac)return;
    if(held||document.hidden){
      custom?.pause();ac.suspend().catch(()=>{});
    }else if(active||introPlaying){
      const blocked=()=>{if(!held&&!document.hidden){active=false;display();notify('輕觸喇叭繼續播放音樂')}};
      ac.resume().catch(blocked);
      if(custom?.paused)custom.play().catch(blocked);
    }
  }
  function hold(value){if(held!==value){held=value;sync()}}
  document.addEventListener('visibilitychange',sync);
  return {hold,finishIntro,start(withIntro){if(!muted)play(withIntro)},
    openingTime(){return introPlaying&&ac.state==='running'?ac.currentTime-origin:null},
    beat(){
    if(!active||held)return 0;
    analyser.getByteFrequencyData(bins);
    let v=0;for(let i=1;i<=10;i++)v+=bins[i];
    return Math.min(1,v/1000)
  }};
}
