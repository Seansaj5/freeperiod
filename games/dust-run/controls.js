// Timing-sensitive presses stay queued until the next fixed simulation step.
export function controls(canvas,playing,onFoot,equip) {
  const keys=new Set(),touches=new Map(),taps=new Set();
  const stick=document.getElementById('stick');
  const knob=stick.firstElementChild;
  let x=0,y=0,drag=null;

  function clearStick(){
    drag=null;
    x=y=0;
    knob.style.transform='';
  }
  function clear(){
    clearStick();
    keys.clear();
    touches.clear();
    taps.clear();
    document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'));
  }
  const codes={
    KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
    KeyW:'up',ArrowUp:'up',ShiftLeft:'sprint',ShiftRight:'sprint',KeyS:'slow',ArrowDown:'slow',
    Space:'jump',KeyE:'toggle',KeyF:'boost',KeyJ:'attack',KeyU:'kick',KeyK:'dodge',KeyL:'guard',
    Digit1:'1',Digit2:'2',Digit3:'3',
  };
  function tap(name){
    if(['1','2','3'].includes(name)) equip(Number(name));
    else taps.add(name);
  }
  addEventListener('keydown',e=>{
    if(!playing() || e.metaKey || e.altKey || e.ctrlKey) return;
    const name=codes[e.code];
    if(!name) return;
    e.preventDefault();
    if(!e.repeat) tap(name);
    keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));

  function bind(el,button){
    el.onpointerdown=e=>{
      if(!playing()) return;
      const name=button||(((onFoot()||e.button===0) && e.pointerType==='mouse')?(e.button===2?'guard':'attack'):'');
      if(!name)return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,name);
      el.classList.add('held');
      tap(name);
    };
    el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
      touches.delete(e.pointerId);
      el.classList.remove('held');
    };
  }
  for(const el of document.querySelectorAll('[data-input]')) bind(el,el.dataset.input);
  bind(canvas);

  function move(e){
    if(e.pointerId!==drag) return;
    const rect=stick.getBoundingClientRect(), radius=rect.width*.33;
    x=(e.clientX-rect.left-rect.width*.5)/radius;
    y=(rect.top+rect.height*.5-e.clientY)/radius;
    const scale=Math.max(1,Math.hypot(x,y));
    x/=scale;
    y/=scale;
    knob.style.transform='translate('+x*radius+'px,'+(-y*radius)+'px)';
  }
  stick.onpointerdown=e=>{
    e.preventDefault();
    drag=e.pointerId;
    stick.setPointerCapture(drag);
    move(e);
  };
  stick.onpointermove=move;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=clearStick;

  function poll(slot){
    const active=new Set(touches.values());
    for(const k of keys) active.add(codes[k]);
    const right=Number(active.has('right'))-Number(active.has('left'));
    const forward=Number(active.has('up'))-Number(active.has('slow'));
    const attack=active.has('attack')||taps.has('attack');
    const frame={
      toggle:taps.has('toggle'),steer:right,boost:taps.has('boost'),jump:taps.has('jump'),
      sprint:active.has('sprint')||active.has('up'),slow:active.has('slow'),
      right:x||right,forward:y||forward,slot,attack:slot===1&&attack,
      kick:taps.has('kick'),guard:active.has('guard'),dodge:taps.has('dodge')||taps.has('jump'),
      shot:slot===2&&attack,toss:slot===3&&taps.has('attack')
    };
    taps.clear();
    return frame;
  }
  return {poll,clear};
}
