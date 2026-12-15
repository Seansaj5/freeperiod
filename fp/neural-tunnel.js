// Neural Tunnel, adapted for the static launcher. A single full-screen triangle
// means the game can start fetching immediately without a second app runtime.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform vec2 size, focus;
uniform float clock, zoom;
uniform vec3 hot, cool;
float lattice(vec3 p) { return dot(cos(p), sin(p.yzx)); }
float knit(float a, float b, float k) {
  float h = clamp(.5 + .5*(b-a)/k,0.,1.);
  return mix(b,a,h)-k*h*(1.-h);
}
float cascade(vec3 p) {
  float held = 100., amp = .6;
  for(int i=0; i<16; i++){
    p.z += held*.6 + clock*.038;
    held = knit(held, abs(lattice(p/amp)*amp), 1.5*amp);
    amp /= 1.25;
  }
  return held;
}
void main(){
  vec2 plate = (uv-.5)*2.*size/size.y;
  vec2 ray = plate*zoom + focus;
  float depth = cascade(normalize(vec3(ray,.17))*1.1);
  float cycle = 4.4 + depth*26. + clock*.23;
  float tint = .5+.5*cos(cycle*1.25+clock*.6+ray.y*1.6+ray.x*1.65);
  float strength = pow(clamp(.5+.74*cos(cycle),0.,1.),1.85);
  vec3 ink = vec3(.018,.019,.043);
  vec3 light = mix(hot,cool,tint);
  vec2 edge=uv-.5;
  float vignette = 1.-.95*dot(edge,edge);
  float mask=smoothstep(.12,.86,length(plate*vec2(.78,1.25)));
  float core=pow(max(0.,1.-abs(cos(cycle)-.55)),5.);
  color = vec4(ink + vignette*(.09+.91*mask)*(light*(.12+.80*strength)+core*.19*hot),1.);
}`;
const rgb = hex => hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export function startTunnel(host, game) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => !motion.matches && document.documentElement.dataset.fx !== 'off';
  const hot = game.accent || '#ba87ff', cool = game.secondary || hot;
  host.style.setProperty('--launch', hot);
  host.style.setProperty('--launch-alt', cool);
  host.style.opacity = '';
  host.classList.remove('gone');
  const canvas = document.createElement('canvas');
  canvas.className = 'neural-tunnel';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  let raf, gl, program, dead = false, exit = 0, started = performance.now();
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  function destroy() {
    if (dead) return;
    dead = true;
    controller.abort();
    cancelAnimationFrame(raf);
    canvas.remove();
    if (gl && program) gl.deleteProgram(program);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  async function finish() {
    if (enabled() && !document.hidden && !dead) {
      await wait(Math.max(0, 780 - (performance.now() - started)));
      if (dead) return;
      exit = performance.now();
      host.style.opacity = '0';
      await wait(400);
    }
    destroy();
  }
  try {
    if (enabled()) gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    if (!gl) return { finish, destroy };
    program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc = name => gl.getUniformLocation(program, name);
    const size = loc('size'), focus = loc('focus'), time = loc('clock'), zoom = loc('zoom');
    gl.uniform3fv(loc('hot'), rgb(hot));
    gl.uniform3fv(loc('cool'), rgb(cool));
    host.prepend(canvas);
    let x = 0, y = 0, tx = 0, ty = 0, last = 0, elapsed = 0, quality = 1, slow = 0;
    function resize() {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
      const ratio = Math.min(1.25, devicePixelRatio, Math.sqrt(850000 / (w*h))) * quality;
      canvas.width = Math.max(1, Math.round(w*ratio));
      canvas.height = Math.max(1, Math.round(h*ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
    }
    function draw(now) {
      raf = 0;
      if (dead || document.hidden || !enabled() || gl.isContextLost()) return;
      const delta = last ? Math.min(.05, (now-last)/1000) : 0;
      last = now;
      elapsed += delta;
      if (delta > .028 && ++slow > 6 && quality > .58) {
        quality *= .76;
        slow = 0;
        resize();
      }
      const ease = 1-Math.exp(-delta*5);
      x += (tx-x)*ease;
      y += (ty-y)*ease;
      gl.uniform2f(focus, x, y);
      gl.uniform1f(time, elapsed + .7);
      const out = exit ? Math.min(1, Math.max(0,(now-exit)/400)) : 0;
      gl.uniform1f(zoom, .74 + .5*Math.exp(-elapsed*2.6) - .55*out*out);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(draw);
    }
    host.addEventListener('pointermove', e => {
      tx = (.5 - e.clientX/innerWidth)*.12;
      ty = (e.clientY/innerHeight - .5)*.12;
    }, options);
    addEventListener('resize', resize, options);
    document.addEventListener('visibilitychange', () => {
      last = 0;
      if (!document.hidden && !raf) raf = requestAnimationFrame(draw);
    }, options);
    motion.addEventListener('change', () => { if (!enabled()) destroy(); }, options);
    resize();
    started = performance.now();
    raf = requestAnimationFrame(draw);
  } catch {
    destroy(); // CSS backdrop and status remain usable without WebGL.
  }
  return { finish, destroy };
}
