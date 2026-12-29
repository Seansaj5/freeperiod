// Render settings are per device. Distances here affect meshes only, never traffic simulation.
// sceneryScale: how far away and how densely things stand; models: how far their finer versions are used, where that is not the same.
// maxScale: pixels of the canvas per CSS pixel, at most. picture: the same for the 3D picture, which film.js then enlarges to the canvas.
export const GRAPHICS = {
  low: {
    hint: 'Simple materials and nearby detail for smoother driving.',
    reflections: false, bloom: false, lamps: 0,
    maxScale: 1, filtering: 2, trafficDistance: 78, grain: 256, sceneryScale: 0.64,
    mirrorHeight: 60, mirrorInterval: 150,
  },
  medium: {
    hint: 'Reflective paint, glass and wet roads.',
    reflections: true, bloom: false, shadows: { maps: [[70, 1]], size: 1536 }, lamps: 1,
    maxScale: 1.25, filtering: 4, trafficDistance: 95, grain: 256, sceneryScale: 0.82,
    mirrorHeight: 90, mirrorInterval: 110,
  },
  high: {
    hint: 'Soft neon glow, dynamic streetlights and a sharper mirror.',
    reflections: true, bloom: true, shadows: { maps: [[32, 1], [170, 2]], size: 2048 }, lamps: 3,
    maxScale: 2, picture: 1.35, filtering: 8, trafficDistance: 115, grain: 512, sceneryScale: 1,
    mirrorHeight: 120, mirrorInterval: 80,
  },
  extreme: {
    hint: 'Soft shadows in every corner, blades of grass, and more detail in the distance.',
    reflections: true, bloom: true, shadows: { maps: [[24, 1], [90, 2], [420, 4]], size: 2048 }, fineSky: true, corners: true, lawn: 34, sharpen: 0.35, lamps: 4,
    maxScale: 2, picture: 1.4, filtering: 12, trafficDistance: 165, grain: 512, sceneryScale: 1.35, models: 1.15,
    mirrorHeight: 160, mirrorInterval: 60,
  },
  blackwell: {
    hint: 'Ray tracing: real reflections, light that bounces off every wall, and soft shadows. For strong graphics cards.',
    reflections: true, bloom: true, shadows: { maps: [[18, 1], [62, 1], [210, 3], [760, 8]], size: 3072 }, fineSky: true, rays: { share: 0.5, most: 8.5e5, reach: 700 }, lawn: 52, sharpen: 0.35, lamps: 5,
    maxScale: 2, picture: 1.4, filtering: 16, trafficDistance: 225, grain: 1024, sceneryScale: 1.75, models: 1.3,
    mirrorHeight: 240, mirrorInterval: 33,
  },
};

export function qualityId(value, weak) {
  // Fast and Pretty used the keys low and high on existing devices.
  if (typeof value === 'string' && Object.hasOwn(GRAPHICS, value)) return value;
  return weak ? 'low' : 'high';
}

// Limit the initial HDR buffers to 4K worth of pixels on large, high-density displays.
export function renderScale(graphics, ratio, width, height) {
  return Math.min(ratio, graphics.maxScale, Math.sqrt(3840 * 2160 / (width * height)));
}
