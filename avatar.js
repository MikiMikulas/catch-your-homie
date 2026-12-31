// Pixel art postava: díly se kreslí do mřížky a černý obrys se dopočítá sám.
const W = 26, H = 33, INK = '#1d2433', WHITE = '#ffffff';
const COLORS = { cervena: '#e4574f', modra: '#4a86e0', zelena: '#4faf6b', fialova: '#9566d6', zluta: '#f2bd2c' };
const SKIN = { kocour: '#f0a04b', robot: '#b9c6d3', duch: '#eef1ff', ufon: '#9ada7a', houba: '#f6e3c5' };
// Každý obdélník: [x, y, šířka, výška, barva]
const HEAD = {
  kocour: [[6, 6, 2, 3, '#f0a04b'], [16, 6, 2, 3, '#f0a04b'], [7, 8, 10, 8, '#f0a04b'], [11, 8, 2, 2, '#c97529'], [4, 12, 2, 1, INK], [18, 12, 2, 1, INK], [4, 14, 2, 1, INK], [18, 14, 2, 1, INK]],
  robot: [[7, 8, 10, 8, '#b9c6d3'], [7, 15, 10, 1, '#8c9bab'], [5, 11, 1, 2, '#e4574f'], [18, 11, 1, 2, '#e4574f']],
  duch: [[8, 8, 8, 1, '#eef1ff'], [7, 9, 10, 7, '#eef1ff'], [7, 14, 1, 2, '#c3cbee'], [16, 14, 1, 2, '#c3cbee']],
  ufon: [[7, 7, 10, 1, '#9ada7a'], [6, 8, 12, 5, '#9ada7a'], [7, 13, 10, 2, '#9ada7a'], [9, 15, 6, 1, '#73b455']],
  houba: [[8, 10, 8, 6, '#f6e3c5'], [8, 5, 8, 1, '#d9695f'], [6, 6, 12, 1, '#d9695f'], [5, 7, 14, 3, '#d9695f'], [7, 7, 2, 2, WHITE], [15, 7, 2, 2, WHITE], [11, 6, 2, 1, WHITE]]
};
const UNKNOWN = [[7, 8, 10, 8, '#d5dae2'], [10, 9, 4, 1, INK], [13, 10, 1, 1, INK], [11, 11, 2, 2, INK], [11, 14, 2, 1, INK]];
const HAT = {
  nic: [], cylindr: [[9, 1, 6, 6, '#4a546b'], [9, 5, 6, 1, '#e4574f'], [7, 7, 10, 1, '#4a546b']],
  kulich: [[11, 0, 2, 2, WHITE], [9, 2, 6, 2, '#58b8b0'], [8, 4, 8, 2, '#58b8b0'], [8, 6, 8, 2, WHITE]],
  koruna: [[8, 3, 1, 4, '#ffc93c'], [11, 3, 2, 4, '#ffc93c'], [15, 3, 1, 4, '#ffc93c'], [8, 5, 8, 3, '#ffc93c'], [11, 6, 2, 1, '#e4574f']],
  hrnec: [[8, 2, 8, 6, '#93a1b0'], [8, 2, 8, 1, '#c6d0da'], [6, 4, 2, 1, '#93a1b0'], [16, 4, 2, 1, '#93a1b0']]
};
const EYES = [[9, 11, 1, 2, INK], [14, 11, 1, 2, INK]];
const MOOD = {
  vesele: [...EYES, [10, 13, 1, 1, INK], [13, 13, 1, 1, INK], [11, 14, 2, 1, INK]],
  drsne: [[8, 11, 3, 2, INK], [13, 11, 3, 2, INK], [11, 11, 2, 1, INK], [8, 11, 1, 1, WHITE], [13, 11, 1, 1, WHITE], [10, 14, 4, 1, INK]],
  ospale: [[8, 12, 3, 1, INK], [13, 12, 3, 1, INK], [11, 14, 2, 1, INK]],
  podezrele: [[8, 11, 3, 1, INK], [13, 10, 3, 1, INK], [9, 12, 1, 1, INK], [14, 12, 1, 1, INK], [11, 14, 4, 1, INK]],
  vydesene: [[8, 10, 3, 3, WHITE], [13, 10, 3, 3, WHITE], [9, 11, 1, 1, INK], [14, 11, 1, 1, INK], [11, 14, 2, 2, INK]]
};
const ITEM = {
  rohlik: [[18, 22, 2, 3, '#d99a4e'], [19, 20, 2, 3, '#d99a4e'], [20, 18, 2, 3, '#d99a4e'], [19, 22, 1, 1, '#f5cf8e'], [20, 20, 1, 1, '#f5cf8e'], [21, 18, 1, 1, '#f5cf8e']],
  hulka: [[19, 20, 1, 6, '#8a5a34'], [18, 17, 3, 3, '#ffc93c'], [19, 18, 1, 1, WHITE]],
  kyticka: [[20, 20, 1, 6, '#3f8f55'], [19, 17, 3, 3, WHITE], [20, 18, 1, 1, '#ffc93c']],
  kafe: [[18, 21, 4, 4, WHITE], [18, 21, 4, 1, '#7a4a2a'], [22, 22, 1, 2, WHITE]],
  ryba: [[18, 21, 4, 3, '#58a6d8'], [22, 22, 1, 1, '#58a6d8'], [23, 21, 1, 3, '#58a6d8'], [19, 22, 1, 1, INK]]
};
function clothes(a) {
  const c = COLORS[a.color] || '#c3cad5', skin = SKIN[a.species] || '#d5dae2', cape = a.outfit === 'plast', top = cape ? '#eef0f4' : c;
  const legs = a.outfit === 'teplaky' ? c : '#4a546b';
  const out = [...(cape ? [[4, 17, 16, 1, c], [3, 18, 18, 9, c]] : []),
    [8, 25, 3, 3, legs], [13, 25, 3, 3, legs], [7, 28, 4, 1, '#7a4a2a'], [13, 28, 4, 1, '#7a4a2a'],
    [8, 16, 8, 1, top], [7, 17, 10, 8, top], [5, 18, 2, 6, top], [17, 18, 2, 6, top], [5, 24, 2, 1, skin], [17, 24, 2, 1, skin],
    [7, 20, 1, 5, INK], [16, 20, 1, 5, INK]];
  const extra = {
    plast: [[7, 16, 10, 2, c], [11, 17, 2, 1, '#ffc93c']],
    svetr: [[8, 19, 8, 1, WHITE], [8, 22, 8, 1, WHITE], [5, 20, 2, 1, WHITE], [17, 20, 2, 1, WHITE]],
    oblek: [[10, 16, 4, 3, WHITE], [11, 19, 2, 2, WHITE], [11, 17, 2, 4, INK], [12, 23, 1, 1, INK]],
    teplaky: [[5, 18, 1, 6, WHITE], [18, 18, 1, 6, WHITE], [12, 17, 1, 8, INK]],
    zupan: [[8, 25, 8, 2, c], [10, 16, 4, 2, skin], [11, 18, 2, 1, skin], [8, 21, 8, 1, WHITE], [10, 22, 1, 3, WHITE]]
  };
  return [...out, ...(extra[a.outfit] || [])];
}
export function avatar(a) {
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const draw = (parts, dy = 0) => { for (const [x, y, w, h, c] of parts || []) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j + dy + 3]?.[i + 1] !== undefined) g[j + dy + 3][i + 1] = c; };
  draw(clothes(a)); draw(HEAD[a.species] || UNKNOWN);
  if (a.species) draw(MOOD[a.mood] || EYES);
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
