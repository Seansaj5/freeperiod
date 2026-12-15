// Only these in-source drawings go into SVG image URLs. Profile fields and uploaded content never enter the markup.
function drawing(id, label, shapes, wide = true) {
  const dims = wide ? 'width="1500" height="600" viewBox="0 0 500 200"' : 'width="512" height="512" viewBox="0 0 128 128"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${dims}>${shapes}</svg>`;
  return Object.freeze({ id, label, src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) });
}

const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const line = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const circle = (fill, x, y, r) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;
const oval = (fill, x, y, rx, ry) => `<ellipse fill="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const rect = (fill, x, y, w, h, r = 0) => `<rect fill="${fill}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const repeat = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join('');
const gradient = (id, colors, x = 0) => `<defs><linearGradient id="${id}" x2="${x}" y2="1">` +
  colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('') + '</linearGradient></defs>';
const sky = (...colors) => gradient('sky', colors) + rect('url(#sky)', 0, 0, 500, 200);
const sparkle = (x, y, r = 7, color = '#fff') =>
  `<g transform="translate(${x} ${y}) scale(${r / 8})">` + path(color, 'M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9') + '</g>';
const stars = repeat(45, i => circle('#fff', (i * 153 + 32) % 500, (i * i * 9 + 14) % 113, .55 + (i % 3) * .25)) +
  sparkle(198, 58, 5) + sparkle(45, 29, 4) + sparkle(393, 42, 6) + sparkle(257, 14, 3);
const birds = line('#4e305e', 2.2, 'M96 54q6 -1 10 4q3 -7 10 -8 M125 45q4 0 6 3q2 -5 7 -6 M139 61q5 -1 9 3q2 -5 7 -6');
const pines = (color, count, y, scale) => repeat(count, i => {
  const height = scale * (18 + (i * 23) % 34 + 18 * Math.cos(i * 6.15));
  return `<g transform="translate(${i * 500 / (count - 1)} ${y}) scale(${height / 45})">` +
    path(color, 'M0 -45L-8 -25H-5L-12 -13H-8L-16 0H16L8 -13H12L5 -25H8Z') + '</g>';
});
const skyline = (color, count, y, range) => repeat(count, i => {
  const top = y - (i * i * 13 + i * 5) % range;
  const width = Math.ceil(500 / count);
  const x = i * 500 / count;
  return rect(color, x, top, width + 1, 200 - top) + rect(color, x + 3, top - 5, width * .45, 6) +
    repeat(5, n => rect((n + i) % 4 ? '#a5aaff' : '#ffb17b', x + 3 + 4 * ((n * 7 + i) % 3), top + 5 + n * 7, 2, 3));
});

export const BANNERS = Object.freeze([
  drawing('alpine', 'Blue summit', sky('#3965cc', '#81cfff', '#e1f9ff') +
    circle('#fff6dc', 298, 77, 45) +
    path('#99caff', 'M0 62L60 98L100 68L199 128L331 82L357 104L425 55L500 98V200H0Z') +
    path('#506cd0', 'M0 104L71 73L109 96L204 32L316 127L395 69L500 112V200H0Z') +
    path('#e3f5ff', 'M115 92L204 32L273 91L222 62L228 79L199 60L175 84L177 65Z M359 96L395 69L443 89L400 81L386 94L388 83Z') +
    path('#344795', 'M0 77L78 133L137 96L190 130L305 138L413 104L500 143V200H0Z') +
    path('#71dcf9', 'M0 140H500V200H0Z') + line('#e6ffff', 2, 'M206 157H262M278 151H332M264 166H304M235 173H271') +
    path('#1d316f', 'M0 108Q169 138 232 191L500 130V200H0Z') + pines('#122358', 42, 201, 1.18)),
  drawing('sunset', 'Peach horizon', sky('#8852ba', '#ff898d', '#ffc97f', '#ffe7b4') +
    circle('#fff1af', 315, 96, 62) + birds +
    path('#b74c84', 'M0 90L96 112L164 105L245 131H0Z M342 130L409 99L450 104L500 88V130Z') +
    gradient('sea', ['#fd956e', '#a33a72']) + rect('url(#sea)', 0, 129, 500, 71) +
    repeat(16, i => oval('#ffe590', 312 + Math.sin(i * 7) * 16, 130 + i * 4.5, 57 - (i * 13) % 48, 1.5)) +
    path('#632a66', 'M0 116L43 135L97 138L143 166L254 200H0Z M385 200L410 175L456 168L500 137V200Z') +
    path('#341944', 'M0 141L51 158L80 184L160 200H0Z M440 200L500 160V200Z')),
  drawing('orbit', 'In orbit', sky('#170e46', '#4b2a9e', '#c275e8') + stars +
    gradient('orb', ['#fff6b5', '#ffad81', '#ea608a', '#863a92'], .55) +
    '<g transform="rotate(-20 316 96)"><ellipse cx="316" cy="96" rx="141" ry="21" fill="none" stroke="#a794ff" stroke-width="10"/>' +
    circle('url(#orb)', 316, 96, 72) +
    line('#fff1ce', 9, 'M175 96A141 21 0 0 0 457 96') + line('#f8c6eb', 2, 'M168 96A148 31 0 0 0 464 96') + '</g>' +
    circle('#9756d6', 86, 107, 26) + circle('#ffc898', 92, 100, 21) + sparkle(138, 58, 9) +
    path('#321963', 'M0 131Q151 140 220 200H0Z M350 200Q431 157 500 159V200Z')),
  drawing('wave', 'Electric current', sky('#120f46', '#5156e1') +
    gradient('a', ['#9cfded', '#4bafff', '#394bdc'], .8) + gradient('b', ['#ffcefb', '#d981fd', '#6b44ee'], .4) +
    path('url(#a)', 'M-5 56C150 264 231 -105 505 28V200H0Z') +
    path('#6335e2', 'M0 103C169 249 287 -109 500 79V200H0Z') +
    path('url(#b)', 'M0 141C192 -85 249 267 500 65V200H0Z') +
    path('url(#a)', 'M0 182C171 24 282 288 500 88V200H0Z') +
    repeat(8, i => line('#ffffff70', 1, `M0 ${22 + i * 6}C172 ${195 + i * 4} 262 ${-54 + i * 2} 500 ${22 + i * 6}`))),
  drawing('sakura', 'Cherry blossom', sky('#c074cd', '#ffbbce', '#ffefce') +
    circle('#fff3db', 325, 86, 55) + path('#b363ab', 'M32 200Q187 151 260 77Q340 151 500 184V200Z') +
    path('#fff0f3', 'M221 111L260 77L307 115L265 98L272 110L256 100L241 111L244 102Z') +
    path('#7a427f', 'M0 148Q190 207 355 150Q464 110 500 130V200H0Z') +
    path('#442451', 'M0 117L72 81L132 32L201 14L146 35L82 93L0 159Z M78 84L82 32L56 8L86 29L88 82Z M500 62L415 19L386 0L427 18L500 49Z') +
    repeat(82, i => {
      const x = (i * 73) % 206;
      return circle(['#d95293', '#ff7fab', '#ffb5cb', '#ffdbe4'][i % 4], i % 5 ? x : 500 - x / 2, (i * 17) % 87 - x * .29, 8 + i % 10);
    }) + repeat(19, i => oval('#ffebfa', i * 29, 40 + (i * 41) % 123, 3.8, 2))),
  drawing('city', 'After hours', sky('#23165e', '#8557e0', '#f98db5', '#ffb680') + stars +
    circle('#ffebcf', 280, 82, 46) + skyline('#7742a4', 29, 146, 69) + skyline('#39277c', 27, 162, 76) +
    path('#1e1950', 'M355 180L364 66H368L371 22L374 66H379L390 180Z') +
    rect('#1e1950', 353, 82, 37, 12, 3) + rect('#f8a2d9', 355, 85, 33, 3) +
    skyline('#151238', 22, 185, 54) + line('#0c0926', 5, 'M0 174H500 M0 189H500') +
    repeat(9, i => rect('#0c0926', 50 + 55 * i, 173, 5, 30))),
  drawing('dunes', 'Golden dunes', sky('#cf4b4b', '#ff9670', '#ffde99') +
    circle('#fff8c0', 209, 85, 57) + birds +
    path('#de5a39', 'M0 118L37 111L47 82H67L71 103L87 97L95 54H127L136 112L183 132H500V200H0Z') +
    path('#ffa34f', 'M0 123Q164 148 310 95Q417 60 500 75V200H0Z') +
    path('#d34b32', 'M146 158Q410 105 423 71Q475 69 500 75V200H0Z') +
    path('#ffb354', 'M0 85Q154 101 286 169L500 200H0Z') +
    path('#9d3236', 'M0 85Q55 132 286 169L500 200H0Z') +
    path('#5b2037', 'M0 180Q184 231 500 111V200H0Z')),
  drawing('aurora', 'Northern lights', sky('#0b183d', '#094965', '#5ebfd3') +
    gradient('glow', ['#0b183d', '#14a79c', '#90ffcb']) +
    path('url(#glow)', 'M0 0H500V55C309 179 216 -7 0 97Z') +
    path('#143460', 'M0 0H500V2C323 170 207 -52 0 82Z') + stars +
    path('#245779', 'M0 125L90 93L190 152L324 97L406 134L500 82V200H0Z') +
    path('#123052', 'M0 160L165 124L312 167L500 125V200H0Z') +
    pines('#0a1d38', 63, 201, 1.5)),
  drawing('reef', 'Tide pool', sky('#4bdfde', '#187bb6', '#11307a') +
    repeat(8, i => path('#ffffff16', `M${i * 86} 0h27l-153 190h-72Z`)) +
    repeat(27, i => circle('#ffffff69', (i * 79) % 500, (i * 39) % 198, 1 + i % 3)) +
    repeat(7, i => {
      const x = 184 + (i * 73) % 250, y = 58 + (i * 41) % 73;
      return `<g transform="translate(${x} ${y})">` + path('#ffbc64', 'M-12 0L-21 -7V7Z') +
        oval(i % 2 ? '#ff936f' : '#ffdf82', 0, 0, 14, 7) + circle('#22204a', 7, -1, 1.8) + '</g>';
    }) +
    path('#16356b', 'M0 114Q98 105 145 181Q305 228 500 120V200H0Z') +
    repeat(9, i => `<g transform="translate(${i % 2 ? i * 15 : 500 - i * 14} ${i * 9})">` +
      line(i % 2 ? '#ff9583' : '#fc6689', 9, 'M20 200V125M20 171Q-4 169 1 141M20 151Q44 148 37 125') + '</g>') +
    path('#0b1c4c', 'M0 150Q108 163 153 200H0Z M342 200Q433 154 500 161V200Z')),
]);

const ink = '#231c42', cream = '#fff7df';
const eyes = (y, distance = 17, color = ink) =>
  oval(color, 64 - distance, y, 4, 6) + oval(color, 64 + distance, y, 4, 6);
const smile = (y, color = ink) => line(color, 3.6, `M56 ${y}q8 10 16 0`);
const blush = (y, color = '#ff9695') => oval(color, 37, y, 7, 4) + oval(color, 91, y, 7, 4);
const cheeks = y => eyes(y) + blush(y + 9) + smile(y + 6);
const ears = (color, inside) =>
  path(color, 'M25 66L25 21Q25 13 31 17L66 43L96 17Q103 13 103 21L103 66Z') +
  path(inside, 'M32 47L32 28L50 43Z M96 47L96 28L78 43Z');
const portrait = (id, label, colors, shapes) => drawing(id, label,
  gradient('bg', colors, .65) + rect('url(#bg)', 0, 0, 128, 128) + sparkle(16, 42, 5) + sparkle(111, 24, 6) +
    shapes + sparkle(104, 100, 7) + circle('#ffffffad', 20, 90, 2.4), false);

export const AVATARS = Object.freeze([
  portrait('cosmo', 'Cosmo the cat', ['#e3c5ff', '#8564f8'],
    ears(ink, '#ff9cc5') + oval(ink, 64, 65, 47, 39) + oval(ink, 64, 128, 42, 40) +
    eyes(60, 19, '#fff7aa') + blush(71, '#ef7ca9') + line(cream, 3, 'M55 71q5 8 9 0q4 8 9 0') + sparkle(64, 40, 8, '#c8a4ff')),
  portrait('pip', 'Pip the frog', ['#fff087', '#ffa94f'],
    oval('#68c471', 64, 122, 40, 43) + circle('#98e976', 38, 44, 22) + circle('#98e976', 90, 44, 22) +
    oval('#98e976', 64, 70, 50, 35) + circle(cream, 38, 44, 14) + circle(cream, 90, 44, 14) +
    eyes(45, 26) + blush(66) + line(ink, 4, 'M46 69Q64 90 82 69') + oval('#d8ff9c', 64, 128, 26, 23)),
  portrait('byte', 'Byte the robot', ['#8df5ff', '#3b7bff'],
    line(ink, 5, 'M64 18V44') + circle('#ffe872', 64, 20, 8) + rect('#3352cb', 12, 54, 104, 30, 10) +
    rect('#b5caff', 31, 86, 66, 57, 23) + rect('#fff', 19, 33, 90, 69, 23) + rect(ink, 28, 44, 72, 48, 16) +
    eyes(63, 17, '#68ffdf') + smile(73, '#68ffdf') + rect('#5c8af0', 48, 109, 32, 8, 4)),
  portrait('miso', 'Miso the fox', ['#ffaba5', '#ec4477'],
    ears('#ff9638', ink) + path('#ff9638', 'M64 31Q110 31 112 76L64 112L16 76Q18 31 64 31') +
    path(cream, 'M16 76Q41 66 64 85Q87 66 112 76Q101 105 64 112Q27 105 16 76') +
    eyes(63, 20) + oval(ink, 64, 83, 8, 5) + line(ink, 3, 'M64 85V90M58 91Q64 95 70 91')),
  portrait('bun', 'Bun the rabbit', ['#ffc8ed', '#d779e9'],
    oval(cream, 43, 46, 14, 35) + oval(cream, 85, 46, 14, 35) +
    oval('#ffadb6', 43, 46, 7, 27) + oval('#ffadb6', 85, 46, 7, 27) +
    oval(cream, 64, 132, 32, 38) + oval(cream, 64, 78, 45, 34) + cheeks(73)),
  portrait('sunny', 'Sunny side', ['#50efe3', '#169baf'],
    path(cream, 'M49 16Q74 5 88 28C98 45 127 41 112 74Q106 87 106 98Q102 119 74 113Q58 107 42 111Q17 118 19 88C22 71 3 60 21 45Q33 40 36 31Z') +
    circle('#ffb032', 64, 66, 35) + circle('#ffd046', 64, 62, 32) + eyes(62, 14) + smile(71) + line(cream, 4, 'M46 44Q49 40 55 39')),
  portrait('orbit', 'Orbit the astronaut', ['#5849ce', '#171748'],
    rect('#a6b5ff', 18, 59, 92, 63, 15) + oval('#fff', 64, 123, 39, 30) + circle('#e4ebff', 64, 60, 46) +
    gradient('visor', ['#4b77e4', '#442069', '#151534']) + rect('url(#visor)', 23, 35, 82, 56, 28) +
    line('#b6f3ff', 5, 'M34 56Q38 45 54 44') + eyes(65, 16, '#baffee') + sparkle(92, 51, 7) + rect('#ff875d', 52, 111, 24, 9, 3)),
  portrait('sprout', 'Sprout', ['#feea82', '#faa164'],
    line('#306751', 5, 'M64 57V30') + path('#288664', 'M64 41Q31 41 29 15Q56 11 64 41') +
    path('#5cb549', 'M64 35Q68 9 95 11Q92 36 64 35') + oval('#ebffe2', 64, 129, 37, 35) +
    oval('#ebffe2', 64, 74, 45, 35) + cheeks(70)),
  portrait('boo', 'Boo the ghost', ['#f6a9fa', '#8648d6'],
    path('#fffaff', 'M23 65Q23 20 64 20T105 65V106Q105 116 96 109L85 100L71 110Q64 115 57 110L43 100L32 109Q23 116 23 106Z') +
    cheeks(59) + oval('#fffaff', 22, 76, 11, 9) + oval('#fffaff', 106, 76, 11, 9)),
  portrait('nova', 'Nova the star', ['#6769f8', '#3d2b84'],
    path('#ffdc52', 'M58 16Q64 5 70 16L84 43L111 47Q123 49 114 59L94 79L98 106Q99 117 88 111L64 98L40 111Q29 117 30 106L34 79L14 59Q5 49 17 47L44 43Z') +
    cheeks(60) + sparkle(58, 37, 5)),
  portrait('mochi', 'Mochi the panda', ['#87fad5', '#34ad91'],
    circle(ink, 34, 40, 19) + circle(ink, 94, 40, 19) + oval(ink, 64, 127, 43, 38) +
    oval(cream, 64, 67, 46, 41) + oval(ink, 43, 62, 13, 15) + oval(ink, 85, 62, 13, 15) +
    circle(cream, 47, 58, 4) + circle(cream, 81, 58, 4) + oval(ink, 64, 76, 6, 4) + smile(83)),
  portrait('cap', 'Button mushroom', ['#ffdfac', '#ff835e'],
    rect(cream, 31, 44, 66, 68, 29) + path('#da3852', 'M13 53Q23 11 64 11Q105 11 115 53Q120 68 107 68H21Q8 68 13 53Z') +
    circle(cream, 64, 34, 14) + circle(cream, 32, 49, 8) + circle(cream, 96, 49, 8) + eyes(82, 14) + smile(90)),
]);

// The same validated profile fields as the individual color controls. A palette leaves pictures and earned flair alone.
function palette(label, name_color, name_color2, theme_a, theme_b, banner_color) {
  return { label, values: { name_color, name_color2, name_fill: 'gradient', theme_a, theme_b, banner_color } };
}
export const PALETTES = [
  palette('Ultraviolet', '#dfbaff', '#8cd9ff', '#362657', '#131329', '#7252be'),
  palette('Sorbet', '#ffe18f', '#ff91b9', '#542246', '#24142a', '#c25473'),
  palette('Sea glass', '#98feda', '#87dcff', '#124241', '#102133', '#158e95'),
  palette('Moonrise', '#badcff', '#bbadff', '#253763', '#11172f', '#506fc2'),
  palette('Honey', '#fff4ab', '#ffb47e', '#543423', '#271519', '#bf672f'),
  palette('Orchid', '#ffafe0', '#d7b6ff', '#4a245a', '#211538', '#a657b4'),
];

// Allow the authenticated server's fixed artwork only. Older servers return just the two vector drawings.
const privateArt = new WeakSet();
export function ownerPictures(response) {
  const valid = (item, id) => item?.id === id && typeof item.label === 'string' &&
    typeof item.src === 'string' && item.src.startsWith('data:image/svg+xml;charset=utf-8,%3Csvg%20') && item.src.length < 80000;
  if (!response?.ok || !valid(response.avatar, 'sovereign') || !valid(response.banner, 'citadel')) throw new TypeError('Unknown artwork');
  for (const art of [response.avatar, response.banner]) privateArt.add(Object.freeze(art));
  const out = { avatar: response.avatar, banner: response.banner };
  const panel = response.panel;
  // PNG signature + IHDR for the supplied 750 x 252 RGB panel. Malformed optional art never blocks the other two.
  if (panel?.id === 'doom' && typeof panel.label === 'string' && typeof panel.src === 'string' && panel.src.length < 500000 &&
    /^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUgAAAu4AAAD8CAIAAA[A-Za-z0-9+/]+={0,2}$/.test(panel.src)) {
    out.panel = Object.freeze(panel);
    privateArt.add(out.panel);
  }
  return out;
}

// Rasterize our own SVG images locally; the normal avatar/banner upload path accepts only bitmap files.
export async function pictureFile(preset) {
  if (!AVATARS.includes(preset) && !BANNERS.includes(preset) && !privateArt.has(preset)) throw new TypeError('Unknown picture');
  if (preset.id === 'doom') {
    const bytes = Uint8Array.from(atob(preset.src.split(',')[1]), char => char.charCodeAt(0));
    return new File([bytes], 'doom.png', { type: 'image/png' });
  }
  const image = new Image();
  image.src = preset.src;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d').drawImage(image, 0, 0);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Image conversion failed');
  return new File([blob], preset.id + '.png', { type: 'image/png' });
}
