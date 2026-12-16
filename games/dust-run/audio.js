// Synthesized hoofbeats, wind and resonant bells. One context per game.
export function soundscape() {
  let ctx,master,noise,wind,filter,muted=false,lastPhase=0;
  function unlock(){
    if(muted) return;
    try{
      if(!ctx){
        ctx=new AudioContext();
        master=ctx.createGain();
        master.gain.value=.64;
        master.connect(ctx.destination);
        noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++) data[i]=2*Math.random()-1;
        const breeze=ctx.createBufferSource();
        breeze.buffer=noise;
        breeze.loop=true;
        filter=ctx.createBiquadFilter();
        filter.type='lowpass';
        wind=ctx.createGain();
        wind.gain.value=0;
        breeze.connect(filter).connect(wind).connect(master);
        breeze.start();
      }
      if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    }catch{}
  }
  function mute(value) {
    muted=value;
    if(master) master.gain.setTargetAtTime(value?0:.64,ctx.currentTime,.02);
  }
  function strike(f,to,volume,len,delay=0,hiss=false) {
    if(muted || !master) return;
    const t=ctx.currentTime+delay;
    const source=hiss?ctx.createBufferSource():ctx.createOscillator();
    const envelope=ctx.createGain();
    envelope.gain.setValueAtTime(.001,t);
    envelope.gain.exponentialRampToValueAtTime(volume,t+.005);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+len);
    envelope.connect(master);
    if(hiss){
      source.buffer=noise;
      const band=ctx.createBiquadFilter();
      band.type='bandpass';
      band.frequency.value=f;
      band.Q.value=1.4;
      source.connect(band).connect(envelope);
      source.start(t,Math.random());
    }else{
      source.frequency.setValueAtTime(f,t);
      source.frequency.exponentialRampToValueAtTime(to,t+len*.57);
      source.connect(envelope);
      source.start(t);
    }
    source.stop(t+len);
  }
  function hoof(v,bridge=false){
    const pitch=(Math.random()*.18+.91)*(bridge?1.35:1);
    strike(172*pitch,61*pitch,.49*v,.146);
    strike(650*pitch,250,.118*v,.05);
    strike(bridge?1970:1140,0,.335*v,.084,0,true);
    strike(500,0,.166*v,.12,.013,true);
  }
  function bell(f,t=0,v=.18){
    strike(f,f,v,.76,t);
    strike(f*2.73,f*2.73,v*.28,.37,t);
    strike(f*4.14,f*4.14,v*.15,.15,t);
  }
  function play(name){
    if(name==='land') hoof(1.2);
    else if(name==='jump') strike(760,0,.19,.41,0,true);
    else if(name==='Stumble') {
      strike(96,36,.41,.52);
      strike(770,0,.56,.33,0,true);
    }else if(name==='Clean jump') {bell(659,0,.08);bell(988,.09,.08)}
    else if(name==='finish') [392,494,587,784,988].forEach((f,i)=>bell(f,i*.14));
    else if(name==='go') {bell(784);bell(1175,.08)}
    else if(name==='count') bell(392,0,.13);
    else if(name==='select') strike(614,200,.2,.11);
  }
  function ride(r,active) {
    if(!master) return;
    const p=r.p, v=active?p.speed:0;
    wind.gain.setTargetAtTime(v*.0046,ctx.currentTime,.25);
    filter.frequency.setTargetAtTime(210+v*14,ctx.currentTime,.2);
    const phase=p.phase/(2*Math.PI);
    if(v>3 && !p.jump && !muted){
      for(const [foot,level] of [[0,1],[.134,.6],[.35,.85],[.505,.44]]){
        if(phase>=foot && (lastPhase<foot || phase<lastPhase)) hoof(level,p.s>=2050 && p.s<2220);
      }
    }
    lastPhase=phase;
  }
  return {unlock,mute,play,ride};
}
