import * as THREE from '../lib/three.module.min.js';

const PULSES = 16, SAMPLES = 360;
const BLUE = '#3F5BFF', PINK = '#E26BFF';
const amplitude = 0.6, frequency = 1.55, twist = 2.4, spin = 0.35, flow = 0.04;
const halfWidth = 0.31, halfHeight = 1.26;
const initialTime = 6;

// Three converts CSS colours to linear RGB before interpolation in Oklab.
function toOklab(hex) {
  const { r, g, b } = new THREE.Color(hex);
  const l = Math.cbrt(0.41222147*r + 0.53633254*g + 0.05144599*b);
  const m = Math.cbrt(0.21190350*r + 0.68069955*g + 0.10739696*b);
  const s = Math.cbrt(0.08830246*r + 0.28171884*g + 0.62997870*b);
  return new THREE.Vector3(
    0.21045426*l + 0.79361779*m - 0.00407205*s,
    1.97799850*l - 2.42859220*m + 0.45059370*s,
    0.02590404*l + 0.78277177*m - 0.80867577*s
  );
}

function wireGeometry(count) {
  const geometry = new THREE.BufferGeometry();
  const vertices = new Float32Array(count * (SAMPLES + 1) * 2 * 4);
  const indices = new Uint32Array(count * SAMPLES * 6);
  let state = 71, index = 0, offset = 0;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count * 2 - 1;
    state = state * 16807 % 2147483647;
    const seed = state / 2147483647;
    for (let j = 0; j <= SAMPLES; j++) {
      const a = offset / 4;
      for (let side = -1; side <= 1; side += 2) {
        vertices[offset++] = u;
        vertices[offset++] = seed;
        vertices[offset++] = j / SAMPLES;
        vertices[offset++] = side;
      }
      if (j === SAMPLES) continue;
      indices[index++] = a;
      indices[index++] = a + 1;
      indices[index++] = a + 2;
      indices[index++] = a + 1;
      indices[index++] = a + 3;
      indices[index++] = a + 2;
    }
  }
  const buffer = new THREE.InterleavedBuffer(vertices, 4);
  geometry.setAttribute('aWire', new THREE.InterleavedBufferAttribute(buffer, 2, 0));
  geometry.setAttribute('aSample', new THREE.InterleavedBufferAttribute(buffer, 2, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  return geometry;
}

const wireVertex = `
  in vec2 aWire, aSample;
  uniform vec2 resolution, scale;
  uniform float extent, t, pixelRatio, hoverEnergy;
  uniform vec3 colorA, colorB;
  uniform vec4 pulses[${PULSES}];
  out vec3 vColor;
  out float vGain, vHalfPx, vDist;

  vec3 labToLinear(vec3 c) {
    vec3 v = mat3(1.,1.,1., .39633778,-.10556135,-.08948418, .21580376,-.06385417,-1.29148555)*c;
    return max(vec3(0.),mat3(4.07674166,-1.268438,.00419609, -3.30771159,2.6097574,-.70341861,
      .23096993,-.34131940,1.7076147)*(v*v*v));
  }

  vec3 palette(float phase) {
    vec3 deep = colorA * vec3(.42,.85,.85);
    float s = fract(phase)*3.;
    vec3 c = mix(deep,colorA,smoothstep(0.,1.,s));
    c = mix(c,colorB,smoothstep(1.,2.,s));
    return labToLinear(mix(c,deep,smoothstep(2.,3.,s)));
  }

  float spine(float x) {
    float f = ${frequency};
    return ${amplitude}*(.62*sin(x*f+t*.33+.4)+.26*sin(x*f*1.93-t*.21+2.1)+.12*sin(x*f*3.07+t*.47+4.2));
  }

  vec3 wire(float x, float u, float seed) {
    float h = ${halfWidth}*(1.+.22*sin(x*.61-t*.19+1.3));
    float theta = ${twist}*x+t*${spin};
    float wobble = .4*(sin(x*2.3+seed*6.2831853+t*.7)*.6+sin(x*3.9-seed*11.3-t*.5)*.4);
    float xi = u+wobble*.05;
    float zeta = .25*(u*u-1./3.)+wobble*.07;
    float y = spine(x)+h*(xi*cos(theta)-zeta*sin(theta));
    float z = xi*sin(theta)+zeta*cos(theta);
    return vec3(x,y,clamp(.5+.5*z,0.,1.));
  }

  void main() {
    float u = aWire.x, seed = aWire.y;
    float x = mix(-extent,extent,aSample.x);
    float delta = extent/${SAMPLES}.;
    vec3 p = wire(x,u,seed);
    vec2 tangent = (wire(x+delta,u,seed)-wire(x-delta,u,seed)).xy * scale * resolution;
    vec2 normal = normalize(vec2(-tangent.y,tangent.x));
    float facing = p.z;
    vHalfPx = 1.35*pixelRatio*mix(.3,1.,pow(facing,3.))*.5;
    vDist = (vHalfPx*2.2+1.5)*aSample.y;
    gl_Position = vec4(p.xy*scale+normal*vDist*2./resolution,0.,1.);
    float light = 0.;
    for (int i=0;i<${PULSES};i++) {
      vec4 pulse = pulses[i];
      float age = t-pulse.y;
      if (age<0. || age>=4.) continue;
      bool wave = pulse.w>1.;
      float travel = age*1.1;
      float front = abs(x-pulse.x)-travel+.05*sin(u*7.+pulse.y*3.7)+(seed-.5)*.025;
      float along = front>0. ? exp(-front*front/.0025) : exp(front/(wave?.32:.13));
      float gap = (u-pulse.z)*13.;
      light += along*smoothstep(0.,.12,travel)*(wave?1.:1.25*exp(-gap*gap))*exp(-age*1.1);
    }
    vec3 base = palette(u*2.2*.5+x*.09-t*${flow});
    vColor = mix(base,vec3(1.,.95,1.),min(1.,light)*.45);
    vGain = mix(.35,1.,pow(facing,1.5))*(1.+light*.9)*(1.+hoverEnergy*.18);
  }`;

const wireFragment = `
  in vec3 vColor;
  in float vGain, vHalfPx, vDist;
  out vec4 fragColor;
  void main() {
    float d = vDist/max(vHalfPx,.55);
    float energy = exp(-d*d)*min(vHalfPx/.55,1.)*vGain*.85;
    fragColor = vec4(vColor*energy,energy);
  }`;

const screenVertex = `
  out vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }`;

const bloomFragment = `
  uniform sampler2D source, base;
  uniform vec2 stepSize;
  in vec2 vUv;
  out vec4 fragColor;
  void main() {
    vec2 d = stepSize;
    vec4 c = texture(source,vUv);
    vec4 corners = texture(source,vUv+d)+texture(source,vUv-d)
      +texture(source,vUv+vec2(d.x,-d.y))+texture(source,vUv+vec2(-d.x,d.y));
    #ifdef UPSAMPLE
      vec4 sides = texture(source,vUv+vec2(d.x,0.))+texture(source,vUv-vec2(d.x,0.))
        +texture(source,vUv+vec2(0.,d.y))+texture(source,vUv-vec2(0.,d.y));
      fragColor = texture(base,vUv)+(4.*c+2.*sides+corners)/16.;
    #else
      fragColor = c*.5+corners*.125;
    #endif
  }`;

const compositeFragment = `
  uniform sampler2D lines, bloom;
  in vec2 vUv;
  out vec4 fragColor;
  void main() {
    vec3 color = texture(lines,vUv).rgb + .45*texture(bloom,vUv).rgb;
    vec3 exposed = 1.-exp(-color*1.6);
    float peak = max(exposed.r,max(exposed.g,exposed.b));
    exposed = mix(exposed,vec3(peak),smoothstep(.75,1.,peak)*.35);
    float vignette = 1.-smoothstep(.28,.5,abs(vUv.y-.5));
    vec3 bg = vec3(.002428,.002428,.005605);
    vec3 rgb = sRGBTransferOETF(vec4(bg+(1.-bg)*exposed*vignette,1.)).rgb;
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
    fragColor = vec4(rgb+grain*vignette/225.,1.);
  }`;

function fallback(root) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox','0 0 1000 560');
  svg.setAttribute('preserveAspectRatio','none');
  svg.style.cssText = 'display:block;width:100%;height:56%';
  svg.innerHTML = `<defs><linearGradient id="ribbon-tint">
    <stop stop-color="${BLUE}"/><stop offset=".55" stop-color="${PINK}"/>
    <stop offset="1" stop-color="${BLUE}"/></linearGradient></defs>`;
  for (let i = -24; i <= 24; i++) {
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', `M-10 ${320+i*3} C220 ${152-i*6} 292 ${297+i*3} 463 ${205-i}
      S720 ${520+i*6} 1010 ${311-i*3}`);
    path.setAttribute('fill','none');
    path.setAttribute('stroke','url(#ribbon-tint)');
    path.setAttribute('opacity','.56');
    svg.append(path);
  }
  root.append(svg);
  return { pulse() {}, destroy() { svg.remove(); } };
}

export function createRibbons(root) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: false, powerPreference: 'low-power' });
  if (!context) return fallback(root);
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: false });
  canvas.style.cssText = 'display:block;width:100%;height:56%';
  root.append(canvas);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const camera = new THREE.Camera();
  const pulses = Array.from({ length: PULSES }, () => new THREE.Vector4(0, -10, 0, 0));
  const resolution = new THREE.Vector2(), scale = new THREE.Vector2();
  const uniforms = {
    t: { value: initialTime }, extent: { value: 0 }, hoverEnergy: { value: 0 },
    colorA: { value: toOklab(BLUE) }, colorB: { value: toOklab(PINK) },
    pixelRatio: { value: 1 }, resolution: { value: resolution },
    scale: { value: scale }, pulses: { value: pulses }
  };
  const material = (vertexShader, fragmentShader, options) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader, fragmentShader,
    depthTest: false, depthWrite: false, ...options
  });
  const wires = new THREE.Mesh(wireGeometry(96), material(wireVertex, wireFragment, {
    uniforms, side: THREE.DoubleSide, transparent: true, forceSinglePass: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor
  }));
  wires.frustumCulled = false;

  const type = renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const lines = target();
  const down = Array.from({ length: 5 }, target);
  const up = Array.from({ length: down.length - 1 }, target);
  const filters = { source: { value: null }, base: { value: null }, stepSize: { value: new THREE.Vector2() } };
  const reduce = material(screenVertex, bloomFragment, { uniforms: filters });
  const expand = material(screenVertex, bloomFragment, { uniforms: filters, defines: { UPSAMPLE: 1 } });
  const composite = material(screenVertex, compositeFragment, {
    uniforms: { lines: { value: lines.texture }, bloom: { value: up[0].texture } }
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composite);
  screen.frustumCulled = false;
  function filter(source, output, base) {
    screen.material = base ? expand : reduce;
    filters.source.value = source.texture;
    filters.base.value = base?.texture;
    filters.stepSize.value.set(1 / source.width, 1 / source.height);
    renderer.setRenderTarget(output);
    renderer.render(screen, camera);
  }
  function render() {
    renderer.setRenderTarget(lines);
    renderer.render(wires, camera);
    let current = lines;
    for (const level of down) {
      filter(current, level);
      current = level;
    }
    for (let i = up.length - 1; i >= 0; i--) {
      filter(current, up[i], down[i]);
      current = up[i];
    }
    screen.material = composite;
    renderer.setRenderTarget(null);
    renderer.render(screen, camera);
  }

  let width, height, frame = 0, last = 0, cursor = 0, destroyed = false;
  function resize() {
    if (destroyed) return;
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1550000 / (width * height)));
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (resolution.x === w && resolution.y === h && uniforms.pixelRatio.value === ratio) return;
    uniforms.pixelRatio.value = ratio;
    scale.set(1 / THREE.MathUtils.clamp(width / height * .8, 1.4, 2.2), 1 / halfHeight);
    uniforms.extent.value = 1.06 / scale.x;
    renderer.setSize(w, h, false);
    resolution.set(w, h);
    lines.setSize(w, h);
    down.forEach((level, i) => {
      level.setSize(Math.max(1, w >> (i+1)), Math.max(1, h >> (i+1)));
      up[i]?.setSize(level.width, level.height);
    });
    resume();
  }

  // Project the pointer back onto the strip in the same coordinates as wire().
  let lastX = -Infinity, lastY = 0;
  function pulse(x = .5) {
    if (destroyed || document.hidden || motion.matches) return;
    pulses[cursor++ % PULSES].set((x * 2 - 1) / scale.x, uniforms.t.value, 0, 2);
  }
  function pointerDown(e) {
    if (e.isPrimary && e.button === 0) pulse(e.clientX / width);
  }
  function pointerMove(e) {
    if (e.pointerType === 'touch' || motion.matches || e.clientY > height) return;
    const x = (e.clientX / width * 2 - 1) / scale.x;
    const y = (1 - e.clientY / height * 2) / scale.y;
    const t = uniforms.t.value, f = frequency;
    const spine = amplitude * (.62*Math.sin(x*f+t*.33+.4) + .26*Math.sin(x*f*1.93-t*.21+2.1)
      + .12*Math.sin(x*f*3.07+t*.47+4.2));
    const h = halfWidth*(1+.22*Math.sin(x*.61-t*.19+1.3));
    const span = h * Math.cos(twist*x+t*spin);
    if (Math.abs(y-spine) > Math.abs(span) + .1) return;
    uniforms.hoverEnergy.value = 1;
    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 50) return;
    lastX = e.clientX;
    lastY = e.clientY;
    const u = Math.abs(span) < .04 ? 0 : THREE.MathUtils.clamp((y-spine)/span, -1, 1);
    pulses[cursor++ % PULSES].set(x, t, u, 1);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 32 && last) return;
    const dt = last ? Math.min(.1, (now-last)/1000) : 0;
    last = now;
    uniforms.t.value += dt * .7;
    uniforms.hoverEnergy.value *= Math.exp(-dt*3);
    render();
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = 0;
    if (document.hidden || destroyed || context.isContextLost()) return;
    if (motion.matches) {
      uniforms.t.value = initialTime;
      uniforms.hoverEnergy.value = 0;
      pulses.forEach(p => { p.y = -10; });
      render();
    } else frame = requestAnimationFrame(tick);
  }
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  window.addEventListener('pointerdown', pointerDown, options);
  window.addEventListener('pointermove', pointerMove, options);
  window.addEventListener('resize', resize, options);
  document.addEventListener('visibilitychange', resume, options);
  motion.addEventListener('change', resume, options);
  canvas.addEventListener('webglcontextlost', () => cancelAnimationFrame(frame), options);
  canvas.addEventListener('webglcontextrestored', resume, options);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    pulse,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const obj of [lines, ...down, ...up, reduce, expand, composite, screen.geometry,
        wires.material, wires.geometry]) obj.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
