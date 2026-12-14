import { CARS, PAINT_SWATCHES } from './cars.js';

const paintNames = ['Mango', 'Hibiscus', 'Lagoon', 'Cherry', 'Pearl', 'Cobalt', 'Tangerine', 'Lime',
  'Obsidian', 'Graphite', 'Silver', 'Mulberry', 'Citron', 'Everglade', 'Ultramarine', 'Violet', 'Bubblegum'];
const hex = h => '#' + h.toString(16).padStart(6, '0');
const paintName = h => paintNames[PAINT_SWATCHES.indexOf(h)] || hex(h);

// Side elevations derived from the same axle, roof and deck dimensions as the mesh.
// Only the active car needs to be built in WebGL.
function silhouette({body:b}) {
  const {r0,r1,f1,f0,h} = b.cab;
  const scale=108/b.L, x=t=>6+108*t, y=m=>46-scale*m;
  const belt=t=>{
    const i=b.top.findIndex(([at])=>at>=t);
    if(i<=0) return b.top[0][1];
    const [a,lo]=b.top[i-1], [z,hi]=b.top[i];
    return lo+(hi-lo)*(t-a)/(z-a);
  };
  const rear=y(belt(r0)), front=y(belt(f0)), roof=y(h), floor=y(b.clear);
  const outline=`M5 ${floor-2}L4 ${rear+3}Q5 ${rear} ${x(r0)} ${rear}
    L${x(r1)-3} ${roof+1} Q${x(r1)} ${roof-1} ${x(f1)} ${roof}
    Q${x(f1)+3} ${roof} ${x(f0)} ${front}
    Q111 ${front+2} 115 ${y(belt(1))+2}L116 ${floor}H9Z`;
  const rim=b.wheel*scale;
  const wheels=b.axle.map(t=>`<g transform="translate(${x(t)} ${46-rim})">
    <circle r="${rim+1.6}" fill="#070d19"/><circle r="${rim*0.72}" fill="#8592ac"/>
    <circle r="${rim*0.52}" fill="#202739"/><circle r="${rim*0.23}" fill="#c5cce0"/></g>`).join('');
  const wing=b.wing?`<path d="M14 ${rear}l-3 -5H3v-2h15v2h-4l3 5Z" fill="currentColor"/>`:'';
  return `<svg viewBox="0 0 120 50" aria-hidden="true">
    ${wing}<path d="${outline}" fill="currentColor"/>
    <path d="M${x(r0)+4} ${rear}L${x(r1)} ${roof+1.5}H${x(f1)}L${x(f0)-3} ${front}Z" fill="#111e34"/>
    <path d="M${x(b.cab.b||r1+0.04)} ${roof}l-2 ${front-roof}" stroke="currentColor" stroke-width="2"/>
    <path d="M6 ${rear+1}L106 ${front+3}L17 ${rear+4}Z" fill="#fff" opacity=".42"/>
    <path d="M6 ${floor-6}L115 ${floor-3}V${floor}H8Z" fill="#081428" opacity=".35"/>
    <path d="M4 ${rear+3}h7l-1 3H4Z" fill="#ff345b"/><path d="M105 ${y(belt(1))}l9 2v2l-7-1Z" fill="#f6fffb"/>
    ${wheels}</svg>`;
}

export function setupShowroom(strip, paints, preview) {
  const cards = CARS.map((car,i) => {
    const button=document.createElement('button');
    button.type='button';
    button.innerHTML=silhouette(car)+`<span>${car.name}</span>`;
    button.onclick=()=>preview(i);
    strip.append(button);
    return button;
  });
  const swatches=PAINT_SWATCHES.map(h=>{
    const b=document.createElement('button');
    b.className='sw';
    b.dataset.c=h;
    b.style.backgroundColor=hex(h);
    b.title=paintName(h);
    b.setAttribute('aria-label','Paint '+b.title);
    paints.append(b);
    return b;
  });
  return (index,save,paintOf)=>{
    const color=paintOf(CARS[index].id);
    for (const [i,button] of cards.entries()) {
      const car=CARS[i], equipped=car.id===save.car;
      button.style.color=hex(paintOf(car.id));
      button.classList.toggle('equipped',equipped);
      button.setAttribute('aria-pressed',String(i===index));
      button.setAttribute('aria-label',car.name+(equipped?', selected car':''));
      button.title=car.cls+' · '+car.trait;
    }
    const active=cards[index];
    if (active.offsetLeft<strip.scrollLeft || active.offsetLeft+active.offsetWidth>strip.scrollLeft+strip.clientWidth) {
      strip.scrollLeft=active.offsetLeft+(active.offsetWidth-strip.clientWidth)/2;
    }
    for(const b of swatches) {
      b.classList.toggle('on',+b.dataset.c===color);
      b.setAttribute('aria-pressed',String(+b.dataset.c===color));
    }
    document.getElementById('g-color').textContent=paintName(color);
  };
}

export function routePreview(lanes) {
  const [title,description]={
    2:['Ocean Drive','Start along South Beach. Watch for the turn onto 5th Street.'],
    3:['MacArthur Causeway','Steer right at the mint arrows to climb the Biscayne Skyway.'],
    4:['Downtown Miami','Four lanes through the towers. Follow the signs to the islands.'],
  }[lanes];
  document.getElementById('r-preview').dataset.start=lanes;
  document.getElementById('r-start').textContent=title;
  document.getElementById('r-detail').textContent=description;
}
