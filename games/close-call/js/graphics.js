// Render settings are per device. Distances here affect meshes only, never traffic simulation.
export const GRAPHICS = {
  low: {
    hint: 'Simple materials and nearby detail for smoother driving.',
    reflections: false, bloom: false, shadowSize: 0, lamps: 0,
    maxScale: 1, filtering: 2, trafficDistance: 78, sceneryScale: 0.64,
    mirrorHeight: 60, mirrorInterval: 150,
  },
  medium: {
    hint: 'Reflective paint, glass and wet roads.',
    reflections: true, bloom: false, shadowSize: 0, lamps: 1,
    maxScale: 1.25, filtering: 4, trafficDistance: 95, sceneryScale: 0.82,
    mirrorHeight: 90, mirrorInterval: 110,
  },
  high: {
    hint: 'Soft neon glow, dynamic streetlights and a sharper mirror.',
    reflections: true, bloom: true, shadowSize: 0, lamps: 3,
    maxScale: 1.5, filtering: 8, trafficDistance: 115, sceneryScale: 1,
    mirrorHeight: 120, mirrorInterval: 80,
  },
  extreme: {
    hint: 'Moving shadows and more detailed cars and scenery in the distance.',
    reflections: true, bloom: true, shadowSize: 1024, lamps: 4,
    maxScale: 1.75, filtering: 12, trafficDistance: 165, sceneryScale: 1.35,
    mirrorHeight: 160, mirrorInterval: 60,
  },
  blackwell: {
    hint: 'Sharpest shadows, longest detail range and smoothest rear-view mirror.',
    reflections: true, bloom: true, shadowSize: 2048, lamps: 5,
    maxScale: 2, filtering: 16, trafficDistance: 225, sceneryScale: 1.75,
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
