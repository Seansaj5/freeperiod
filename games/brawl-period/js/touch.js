// On-screen controls for phones, tablets and touch laptops: a floating stick and five buttons.
export class Touch {
  constructor(root, state, onPause) {
    this.root = root; this.s = state; this.onPause = onPause;
    root.innerHTML = `
      <div class="stick"><div class="knob"></div></div>
      <button class="tb" data-b="attack" style="right:19vmin;bottom:7vmin;background:#c4f53d">ATK</button>
      <button class="tb" data-b="special" style="right:4vmin;bottom:16vmin;background:#ff3df2">SPC</button>
      <button class="tb" data-b="jump" style="right:19vmin;bottom:23vmin;background:#7cf5ff">JMP</button>
      <button class="tb" data-b="shield" style="right:34vmin;bottom:5vmin;background:#ffd34d;width:11vmin;height:11vmin">SHD</button>
      <button class="tb" data-b="grab" style="right:4vmin;bottom:32vmin;background:#ff9a4d;width:11vmin;height:11vmin">GRB</button>
      <button class="tb" data-b="super" style="right:34vmin;bottom:19vmin;background:#ffffff;width:11vmin;height:11vmin">SUP</button>
      <button class="pause-t">II</button>`;
    const stick = root.querySelector('.stick'), knob = root.querySelector('.knob');
    let sid = null, cx = 0, cy = 0;
    const R = () => stick.getBoundingClientRect().width / 2;
    stick.addEventListener('pointerdown', (e) => {
      sid = e.pointerId; const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      stick.setPointerCapture(e.pointerId); move(e); e.preventDefault();
    });
    const move = (e) => {
      if (e.pointerId !== sid) return;
      let dx = (e.clientX - cx) / R(), dy = (e.clientY - cy) / R();
      const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      knob.style.transform = `translate(${dx * R() * 0.6}px, ${dy * R() * 0.6}px)`;
      const dz = 0.22;
      this.s.x = Math.abs(dx) < dz ? 0 : dx; this.s.y = Math.abs(dy) < dz ? 0 : -dy;
    };
    stick.addEventListener('pointermove', move);
    const end = (e) => { if (e.pointerId !== sid) return; sid = null; this.s.x = 0; this.s.y = 0; knob.style.transform = ''; };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    for (const b of root.querySelectorAll('.tb')) {
      const name = b.dataset.b;
      b.addEventListener('pointerdown', (e) => { this.s[name] = true; b.classList.add('on'); b.setPointerCapture(e.pointerId); e.preventDefault(); });
      const up = () => { this.s[name] = false; b.classList.remove('on'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    }
    root.querySelector('.pause-t').addEventListener('click', () => this.onPause());
  }
  show(on) { this.root.hidden = !on; }
}
