// The instruments of the Solstice R (see kit.js). One picture feeds both faces of the folding display: the whole one above, the strip in its top edge below.
import { CENTRE_PX, FACE_H, FACE_PX, LAMPS_PX, RING, STRIP_H, drawCentre, drawDials, drawLamps, lampsKey, turn } from '../solstice-screens.js';

const cut = STRIP_H / (FACE_H + STRIP_H);
export default {
  crops: { face: [0, cut, 1, 1], strip: [0, 0, 1, cut] },
  px: FACE_PX, fine: 1.35, low: 0.8,
  face: drawDials,
  needles: [{ x: RING.x, y: RING.y, len: RING.r + 5, from: RING.r - 34, w: 13, tip: 4, col: 0xffffff, at: (s) => turn((s.rpm || 0) / 1000) }],
  screens: {
    centre: { px: CENTRE_PX, fine: 1.5, draw: drawCentre },
    lampsL: { px: LAMPS_PX, draw: (g, W, H, s) => drawLamps(g, W, H, s, -1), key: lampsKey },
    lampsR: { px: LAMPS_PX, draw: (g, W, H, s) => drawLamps(g, W, H, s, 1), key: lampsKey },
  },
};
