// Pixel art postava: díly se kreslí do mřížky a černý obrys se dopočítá sám.
const W = 26, H = 33, INK = '#1d2433', WHITE = '#ffffff';
const COLORS = { cervena: '#e4574f', modra: '#4a86e0', zelena: '#4faf6b', fialova: '#9566d6', zluta: '#f2bd2c', ruzova: '#ef8fb5', oranzova: '#ef8636', tyrkys: '#35b5b0', cerna: '#3d4660', bila: '#f3f4f7' };
const SKIN = { kocour: '#f0a04b', robot: '#b9c6d3', duch: '#eef1ff', ufon: '#9ada7a', houba: '#f6e3c5', pes: '#c98f5a', zaba: '#6dbb5a', drak: '#3fa58a', kostlivec: '#f1eee2', carodej: '#f2c9a0', upir: '#d9dbe8', kaktus: '#5fae57' };
const TINT = { ruzova: '#f4a3c0', modra: '#7fb2ee', fialova: '#b795e6', zlata: '#f6cf4a', seda: '#a9b0bd' };
// Lidé: pleť a účes; vlasy se kreslí přes obličej, čepice přes vlasy.
const HUMAN_SKIN = { s1: '#f6cfae', s2: '#e8b78c', s3: '#bd8257', s4: '#8a5a3c' };
const HAIR_COLOR = { hneda: '#6f4527', cerna: '#39334a', blond: '#e9c35c', sediva: '#b4bac6', zrzava: '#c9602d' };
const SHORT = [[7, 6, 10, 3], [7, 9, 1, 2], [16, 9, 1, 2]];
const HAIR = {
  kratke: SHORT, dlouhe: [[7, 6, 10, 3], [6, 8, 1, 10], [17, 8, 1, 10], [7, 9, 1, 4], [16, 9, 1, 4]], drdol: [...SHORT, [10, 3, 4, 3]],
  ples: [[7, 10, 1, 3], [16, 10, 1, 3]], kudrny: [[6, 5, 12, 3], [5, 7, 2, 5], [17, 7, 2, 5], [7, 8, 10, 1]],
  vousac: [...SHORT, [7, 13, 1, 3], [16, 13, 1, 3], [8, 15, 8, 2]], culik: [...SHORT, [17, 7, 2, 2], [18, 9, 2, 6]]
};
const human = a => [[7, 8, 10, 8, skinOf(a)], ...(HAIR[a.hair] || []).map(r => [...r, HAIR_COLOR[a.hairColor] || '#6f4527'])];
const skinOf = a => a.species === 'clovek' ? HUMAN_SKIN[a.skin] || HUMAN_SKIN.s1 : TINT[a.tint] || SKIN[a.species] || '#d5dae2';
const shade = (hex, f = 0.75) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
// Každý obdélník: [x, y, šířka, výška, barva]; b je barva postavy, d její tmavší odstín
const HEAD = {
  kocour: (b, d) => [[6, 6, 2, 3, b], [16, 6, 2, 3, b], [7, 8, 10, 8, b], [11, 8, 2, 2, d], [4, 12, 2, 1, INK], [18, 12, 2, 1, INK], [4, 14, 2, 1, INK], [18, 14, 2, 1, INK]],
  robot: (b, d) => [[7, 8, 10, 8, b], [7, 15, 10, 1, d], [5, 11, 1, 2, '#e4574f'], [18, 11, 1, 2, '#e4574f']],
  duch: (b, d) => [[8, 8, 8, 1, b], [7, 9, 10, 7, b], [7, 14, 1, 2, d], [16, 14, 1, 2, d]],
  ufon: (b, d) => [[7, 7, 10, 1, b], [6, 8, 12, 5, b], [7, 13, 10, 2, b], [9, 15, 6, 1, d]],
  houba: b => [[8, 10, 8, 6, b], [8, 5, 8, 1, '#d9695f'], [6, 6, 12, 1, '#d9695f'], [5, 7, 14, 3, '#d9695f'], [7, 7, 2, 2, WHITE], [15, 7, 2, 2, WHITE], [11, 6, 2, 1, WHITE]],
  pes: (b, d) => [[7, 8, 10, 8, b], [5, 8, 2, 6, d], [17, 8, 2, 6, d], [10, 12, 4, 4, '#f7e6cf'], [11, 12, 2, 1, INK]],
  zaba: b => [[7, 6, 3, 3, b], [14, 6, 3, 3, b], [6, 9, 12, 6, b], [8, 15, 8, 1, b], [7, 13, 1, 1, '#f08a9b'], [16, 13, 1, 1, '#f08a9b']],
  drak: (b, d) => [[8, 5, 1, 3, '#f7e6cf'], [15, 5, 1, 3, '#f7e6cf'], [7, 8, 10, 8, b], [5, 9, 2, 2, d], [17, 9, 2, 2, d], [11, 8, 2, 2, d], [9, 13, 6, 3, shade(b, 1.3)]],
  kostlivec: (b, d) => [[7, 7, 10, 7, b], [9, 14, 6, 2, b], [8, 10, 3, 3, d], [13, 10, 3, 3, d], [10, 15, 1, 1, d], [13, 15, 1, 1, d]],
  carodej: b => [[8, 8, 8, 8, b], [7, 8, 1, 8, WHITE], [16, 8, 1, 8, WHITE], [8, 13, 1, 3, WHITE], [15, 13, 1, 3, WHITE], [8, 15, 8, 3, WHITE], [10, 18, 4, 2, WHITE]],
  upir: b => [[7, 9, 10, 7, b], [6, 11, 1, 2, b], [17, 11, 1, 2, b], [7, 7, 10, 2, '#4a3a66'], [7, 9, 1, 2, '#4a3a66'], [16, 9, 1, 2, '#4a3a66'], [11, 9, 2, 1, '#4a3a66'], [10, 15, 1, 1, WHITE], [13, 15, 1, 1, WHITE]],
  kaktus: (b, d) => [[8, 6, 8, 10, b], [5, 8, 2, 4, b], [7, 11, 1, 1, b], [17, 7, 2, 4, b], [16, 10, 1, 1, b], [9, 8, 1, 1, d], [14, 9, 1, 1, d], [12, 7, 1, 1, d], [11, 4, 2, 2, '#f08ab0']]
};
const UNKNOWN = [[7, 8, 10, 8, '#d5dae2'], [10, 9, 4, 1, INK], [13, 10, 1, 1, INK], [11, 11, 2, 2, INK], [11, 14, 2, 1, INK]];
const HAT = {
  nic: [], cylindr: [[9, 1, 6, 6, '#4a546b'], [9, 5, 6, 1, '#e4574f'], [7, 7, 10, 1, '#4a546b']],
  kulich: [[11, 0, 2, 2, WHITE], [9, 2, 6, 2, '#58b8b0'], [8, 4, 8, 2, '#58b8b0'], [8, 6, 8, 2, WHITE]],
  koruna: [[8, 3, 1, 4, '#ffc93c'], [11, 3, 2, 4, '#ffc93c'], [15, 3, 1, 4, '#ffc93c'], [8, 5, 8, 3, '#ffc93c'], [11, 6, 2, 1, '#e4574f']],
  hrnec: [[8, 2, 8, 6, '#93a1b0'], [8, 2, 8, 1, '#c6d0da'], [6, 4, 2, 1, '#93a1b0'], [16, 4, 2, 1, '#93a1b0']],
  kovboj: [[9, 3, 6, 4, '#a86b3c'], [9, 6, 6, 1, '#6b4022'], [5, 6, 1, 1, '#a86b3c'], [18, 6, 1, 1, '#a86b3c'], [5, 7, 14, 1, '#a86b3c']],
  kouzelnik: [[11, -1, 2, 2, '#6a55c2'], [10, 1, 4, 2, '#6a55c2'], [9, 3, 6, 2, '#6a55c2'], [8, 5, 8, 2, '#6a55c2'], [6, 7, 12, 1, '#6a55c2'], [11, 2, 1, 1, '#ffc93c'], [13, 5, 1, 1, '#ffc93c'], [9, 6, 1, 1, '#ffc93c']],
  viking: [[8, 4, 8, 4, '#aab6c4'], [8, 7, 8, 1, '#7a4a2a'], [6, 5, 2, 2, '#f7e6cf'], [5, 2, 1, 4, '#f7e6cf'], [16, 5, 2, 2, '#f7e6cf'], [18, 2, 1, 4, '#f7e6cf']],
  sluchatka: [[8, 5, 8, 1, '#4a546b'], [6, 6, 2, 1, '#4a546b'], [16, 6, 2, 1, '#4a546b'], [5, 7, 1, 3, '#4a546b'], [18, 7, 1, 3, '#4a546b'], [5, 10, 2, 4, '#e4574f'], [17, 10, 2, 4, '#e4574f']],
  venec: [[7, 7, 10, 1, '#3f8f55'], [7, 6, 2, 2, '#ef8fb5'], [11, 6, 2, 2, '#ffc93c'], [15, 6, 2, 2, WHITE]],
  ksiltovka: [[8, 4, 8, 4, '#e4574f'], [11, 5, 2, 2, WHITE], [15, 7, 5, 1, '#b53c35']]
};
const FACE = {
  bryle: [[8, 10, 3, 1, '#b5432f'], [8, 13, 3, 1, '#b5432f'], [7, 11, 1, 2, '#b5432f'], [11, 11, 2, 1, '#b5432f'], [13, 10, 3, 1, '#b5432f'], [13, 13, 3, 1, '#b5432f'], [16, 11, 1, 2, '#b5432f']],
  knir: [[9, 13, 6, 1, '#5a3a24'], [8, 14, 1, 1, '#5a3a24'], [15, 14, 1, 1, '#5a3a24']],
  paska: [[7, 9, 10, 1, INK], [13, 10, 3, 3, INK]],
  monokl: [[13, 10, 3, 1, '#e0a400'], [13, 13, 3, 1, '#e0a400'], [12, 11, 1, 2, '#e0a400'], [16, 11, 1, 5, '#e0a400']],
  nos: [[11, 12, 2, 2, '#e4574f']],
  tvare: [[8, 13, 2, 1, '#f27f95'], [14, 13, 2, 1, '#f27f95']]
};
const EYES = [[9, 11, 1, 2, INK], [14, 11, 1, 2, INK]];
const MOOD = {
  vesele: [...EYES, [10, 13, 1, 1, INK], [13, 13, 1, 1, INK], [11, 14, 2, 1, INK]],
  drsne: [[8, 11, 3, 2, INK], [13, 11, 3, 2, INK], [11, 11, 2, 1, INK], [8, 11, 1, 1, WHITE], [13, 11, 1, 1, WHITE], [10, 14, 4, 1, INK]],
  ospale: [[8, 12, 3, 1, INK], [13, 12, 3, 1, INK], [11, 14, 2, 1, INK]],
  podezrele: [[8, 11, 3, 1, INK], [13, 10, 3, 1, INK], [9, 12, 1, 1, INK], [14, 12, 1, 1, INK], [11, 14, 4, 1, INK]],
  vydesene: [[8, 10, 3, 3, WHITE], [13, 10, 3, 3, WHITE], [9, 11, 1, 1, INK], [14, 11, 1, 1, INK], [11, 14, 2, 2, INK]],
  nastvane: [...EYES, [8, 9, 2, 1, INK], [10, 10, 1, 1, INK], [14, 9, 2, 1, INK], [13, 10, 1, 1, INK], [10, 14, 4, 1, INK]],
  zamilovane: [...[8, 13].flatMap(x => [[x, 10, 1, 1, '#e4574f'], [x + 2, 10, 1, 1, '#e4574f'], [x, 11, 3, 1, '#e4574f'], [x + 1, 12, 1, 1, '#e4574f']]), [10, 13, 1, 1, INK], [13, 13, 1, 1, INK], [11, 14, 2, 1, INK]],
  mrka: [[9, 11, 1, 2, INK], [13, 12, 3, 1, INK], [10, 13, 1, 1, INK], [13, 13, 1, 1, INK], [11, 14, 2, 1, INK]],
  jazyk: [...EYES, [10, 13, 4, 1, INK], [11, 14, 2, 2, '#e4574f']]
};
const ITEM = {
  rohlik: [[18, 22, 2, 3, '#d99a4e'], [19, 20, 2, 3, '#d99a4e'], [20, 18, 2, 3, '#d99a4e'], [19, 22, 1, 1, '#f5cf8e'], [20, 20, 1, 1, '#f5cf8e'], [21, 18, 1, 1, '#f5cf8e']],
  hulka: [[19, 20, 1, 6, '#8a5a34'], [18, 17, 3, 3, '#ffc93c'], [19, 18, 1, 1, WHITE]],
  kyticka: [[20, 20, 1, 6, '#3f8f55'], [19, 17, 3, 3, WHITE], [20, 18, 1, 1, '#ffc93c']],
  kafe: [[18, 21, 4, 4, WHITE], [18, 21, 4, 1, '#7a4a2a'], [22, 22, 1, 2, WHITE]],
  ryba: [[18, 21, 4, 3, '#58a6d8'], [22, 22, 1, 1, '#58a6d8'], [23, 21, 1, 3, '#58a6d8'], [19, 22, 1, 1, INK]],
  nic: [],
  destnik: [[20, 16, 1, 10, '#8a5a34'], [17, 15, 7, 2, '#ef8636'], [18, 14, 5, 1, '#ef8636'], [20, 14, 1, 3, WHITE]],
  kytara: [[19, 21, 4, 4, '#c97529'], [20, 22, 2, 2, INK], [20, 14, 1, 7, '#7a4a2a'], [19, 13, 3, 1, '#7a4a2a']],
  mec: [[20, 13, 1, 8, '#cfd8e2'], [19, 21, 3, 1, '#ffc93c'], [20, 22, 1, 3, '#8a5a34']],
  zmrzlina: [[20, 17, 1, 1, '#f7a8c4'], [19, 18, 3, 3, '#f7a8c4'], [19, 21, 3, 1, '#d99a4e'], [20, 22, 1, 2, '#d99a4e']],
  balonek: [[19, 9, 4, 5, '#e4574f'], [20, 14, 2, 1, '#e4574f'], [20, 10, 1, 1, WHITE], [20, 16, 1, 9, INK]],
  jizdenka: [[18, 21, 5, 3, '#ffe9a8'], [19, 22, 3, 1, INK]]
};
function clothes(a) {
  const c = COLORS[a.color] || '#c3cad5', skin = skinOf(a), cape = a.outfit === 'plast';
  const top = { plast: '#eef0f4', namornik: '#eef0f4', lacle: '#eef0f4', brneni: '#aab6c4' }[a.outfit] || c;
  const legs = ['teplaky', 'lacle'].includes(a.outfit) ? c : '#4a546b';
  const out = [...(cape ? [[4, 17, 16, 1, c], [3, 18, 18, 9, c]] : []),
    [8, 25, 3, 3, legs], [13, 25, 3, 3, legs], [7, 28, 4, 1, '#7a4a2a'], [13, 28, 4, 1, '#7a4a2a'],
    [8, 16, 8, 1, top], [7, 17, 10, 8, top], [5, 18, 2, 6, top], [17, 18, 2, 6, top], [5, 24, 2, 1, skin], [17, 24, 2, 1, skin],
    [7, 20, 1, 5, INK], [16, 20, 1, 5, INK]];
  const white = a.color === 'bila', line = white ? '#aab6c4' : WHITE, stripe = white ? '#aab6c4' : c;
  const extra = {
    plast: [[7, 16, 10, 2, c], [11, 17, 2, 1, '#ffc93c']],
    svetr: [[8, 19, 8, 1, line], [8, 22, 8, 1, line], [5, 20, 2, 1, line], [17, 20, 2, 1, line]],
    oblek: [[10, 16, 4, 3, WHITE], [11, 19, 2, 2, WHITE], [11, 17, 2, 4, INK], [12, 23, 1, 1, INK]],
    teplaky: [[5, 18, 1, 6, line], [18, 18, 1, 6, line], [12, 17, 1, 8, INK]],
    zupan: [[8, 25, 8, 2, c], [10, 16, 4, 2, skin], [11, 18, 2, 1, skin], [8, 21, 8, 1, WHITE], [10, 22, 1, 3, WHITE]],
    mikina: [[9, 16, 6, 2, shade(c)], [9, 21, 6, 3, shade(c)], [10, 18, 1, 2, WHITE], [13, 18, 1, 2, WHITE]],
    brneni: [[8, 17, 8, 1, '#dbe3ec'], [11, 18, 2, 6, c], [5, 18, 2, 2, '#dbe3ec'], [17, 18, 2, 2, '#dbe3ec'], [8, 24, 8, 1, '#7d8a9a']],
    havaj: [[11, 16, 2, 2, skin], ...[[9, 18], [14, 19], [10, 21], [13, 23], [5, 20], [18, 21]].map(([x, y]) => [x, y, 1, 1, WHITE]), ...[[8, 22], [12, 19], [15, 21], [9, 24]].map(([x, y]) => [x, y, 1, 1, '#ffe14d'])],
    namornik: [[8, 18, 8, 1, stripe], [8, 20, 8, 1, stripe], [8, 22, 8, 1, stripe], [5, 19, 2, 1, stripe], [17, 19, 2, 1, stripe], [5, 21, 2, 1, stripe], [17, 21, 2, 1, stripe]],
    lacle: [[9, 19, 6, 6, c], [9, 17, 1, 2, c], [14, 17, 1, 2, c], [11, 20, 2, 2, shade(c)]]
  };
  return [...out, ...(extra[a.outfit] || [])];
}
export function avatar(a) {
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const draw = (parts, dy = 0) => { for (const [x, y, w, h, c] of parts || []) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j + dy + 3]?.[i + 1] !== undefined) g[j + dy + 3][i + 1] = c; };
  draw(clothes(a)); draw(a.species === 'clovek' ? human(a) : HEAD[a.species]?.(skinOf(a), shade(skinOf(a))) || UNKNOWN);
  if (a.species) { draw(MOOD[a.mood] || EYES); draw(FACE[a.face]); }
  draw(HAT[a.hat], a.species === 'houba' ? -2 : 0); draw(ITEM[a.item]);
  const solid = (x, y) => g[y]?.[x] && g[y][x] !== INK;
  const px = g.map((row, y) => row.map((c, x) => c || (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1) ? INK : null)));
  let out = '';
  px.forEach((row, y) => { for (let x = 0; x < W;) { let n = 1; while (x + n < W && row[x + n] === row[x]) n++; if (row[x]) out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${row[x]}"/>`; x += n; } });
  return `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="Pixelová postava">${out}</svg>`;
}
// Emoji nakreslené na 16 × 16 px a zvětšené bez vyhlazení.
export function pixelIcon(emoji) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const x = c.getContext('2d'); x.font = '13px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 8, 9);
  return `<img class="icon" alt="" src="${c.toDataURL()}">`;
}
