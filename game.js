export function randomInt(min, max) {
  if (max === undefined) [min, max] = [0, min];
  return min + Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * (max - min));
}

// Knihovna dílů pro tvůrce. Postavy jsou smyšlené bytosti, ne podobizny skutečných lidí.
export const PARTS = [
  { id: 'species', name: 'Postava', o: { kocour: 'Kocour', robot: 'Robot', duch: 'Duch', ufon: 'Ufon', houba: 'Houbák', pes: 'Pes', zaba: 'Žabák', drak: 'Drak', kostlivec: 'Kostlivec', carodej: 'Čaroděj', upir: 'Upír', kaktus: 'Kaktus', clovek: 'Člověk' } },
  { id: 'skin', name: 'Pleť', only: 'clovek', o: { s1: 'Světlá', s2: 'Medová', s3: 'Hnědá', s4: 'Tmavá' } },
  { id: 'hair', name: 'Účes', only: 'clovek', o: { kratke: 'Krátké', dlouhe: 'Dlouhé', drdol: 'Drdol', ples: 'Pleš', kudrny: 'Kudrny', vousac: 'Vousy', culik: 'Culík' } },
  { id: 'hairColor', name: 'Barva vlasů', only: 'clovek', o: { hneda: 'Hnědá', cerna: 'Černá', blond: 'Blond', sediva: 'Šedivá', zrzava: 'Zrzavá' } },
  { id: 'tint', name: 'Barva', not: 'clovek', o: { puvodni: 'Původní', ruzova: 'Růžová', modra: 'Modrá', fialova: 'Fialová', zlata: 'Zlatá', seda: 'Šedá' } },
  { id: 'mood', name: 'Výraz', o: { vesele: 'Veselý', drsne: 'Drsný', ospale: 'Ospalý', podezrele: 'Podezřívavý', vydesene: 'Vyděšený', nastvane: 'Naštvaný', zamilovane: 'Zamilovaný', mrka: 'Mrká', jazyk: 'Jazyk' } },
  { id: 'face', name: 'Obličej', o: { nic: 'Nic', bryle: 'Brýle', knir: 'Knír', paska: 'Páska', monokl: 'Monokl', nos: 'Klaunský nos', tvare: 'Tvářičky' } },
  { id: 'hat', name: 'Hlava', o: { nic: 'Nic', cylindr: 'Cylindr', kulich: 'Kulich', koruna: 'Koruna', hrnec: 'Hrnec', kovboj: 'Klobouk', kouzelnik: 'Kouzelnický', viking: 'Viking', sluchatka: 'Sluchátka', venec: 'Věnec', ksiltovka: 'Kšiltovka' } },
  { id: 'outfit', name: 'Oblečení', o: { plast: 'Plášť', svetr: 'Svetr', oblek: 'Oblek', teplaky: 'Tepláky', zupan: 'Župan', mikina: 'Mikina', brneni: 'Brnění', havaj: 'Havaj', namornik: 'Námořník', lacle: 'Lacláče' } },
  { id: 'color', name: 'Barva oblečení', o: { cervena: 'Červená', modra: 'Modrá', zelena: 'Zelená', fialova: 'Fialová', zluta: 'Žlutá', ruzova: 'Růžová', oranzova: 'Oranžová', tyrkys: 'Tyrkysová', cerna: 'Černá', bila: 'Bílá' } },
  { id: 'item', name: 'V ruce', o: { nic: 'Nic', rohlik: 'Rohlík', hulka: 'Hůlka', kyticka: 'Kytka', kafe: 'Kafe', ryba: 'Ryba', destnik: 'Deštník', kytara: 'Kytara', mec: 'Meč', zmrzlina: 'Zmrzlina', balonek: 'Balónek', jizdenka: 'Jízdenka' } }
];
const pick = a => a[randomInt(a.length)];
export function validAnswers(a) {
  return !!a && typeof a === 'object' && PARTS.every(q => typeof a[q.id] === 'string' && Object.hasOwn(q.o, a[q.id]));
}
export const partsFor = a => PARTS.filter(p => (!p.only || p.only === a.species) && p.not !== a.species);
export const randomAnswers = () => Object.fromEntries(PARTS.map(p => [p.id, pick(Object.keys(p.o))]));

const R = 6371000, rad = d => d * Math.PI / 180;
export function distance(a, b) {
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
}
export function offset({ lat, lng }, min, max) {
  const d = randomInt(min, max + 1), t = rad(randomInt(360));
  const nlng = lng + d * Math.sin(t) / (R * Math.cos(rad(lat))) * 180 / Math.PI;
  return { lat: lat + d * Math.cos(t) / R * 180 / Math.PI, lng: ((nlng + 540) % 360) - 180 };
}

export const CATCH_RADIUS = 40;
export const isNight = t => { const h = new Date(t).getHours(); return h >= 22 || h < 5; };
const WEIGHT = { 'běžný': 55, 'vzácný': 28, 'epický': 13, 'legendární': 4 };
// Vzácnost se losuje první, až potom konkrétní člověk. V noci je větší šance na legendární.
export function drawPerson(people, now) {
  const weight = r => WEIGHT[r] * (r === 'legendární' && isNight(now) ? 3 : 1);
  const kinds = [...new Set(people.map(p => p.rarity))];
  let roll = randomInt(kinds.reduce((s, r) => s + weight(r), 0));
  for (const r of kinds) { if (roll < weight(r)) return pick(people.filter(p => p.rarity === r)); roll -= weight(r); }
}

// Dárky: postava naznačí, co by chtěla. Krok se v uložených datech dál jmenuje 'fetch'.
export const GIFTS = {
  pivo: { icon: '🍺', name: 'Pivo', hint: 'Bodlo by mi něco s pořádnou pěnou.' },
  kafe: { icon: '☕', name: 'Kafe', hint: 'Zívám od rána, potřebuju něco na probuzení.' },
  kolac: { icon: '🥧', name: 'Koláč', hint: 'Mám chuť na něco sladkého z trouby.' },
  kytka: { icon: '🌼', name: 'Kytku', hint: 'Udělalo by mi radost něco, co voní a dá se do vázy.' },
  zmrzlina: { icon: '🍦', name: 'Zmrzlinu', hint: 'Chci něco studeného v kornoutu.' },
  balonek: { icon: '🎈', name: 'Balónek', hint: 'Můj sen je mít něco, co samo letí nahoru.' },
  knizka: { icon: '📖', name: 'Knížku', hint: 'Hodilo by se mi něco na čtení do tramvaje.' }
};
const did = (l, q) => l.filter(c => c.quests?.includes(q)).length;
export const BADGES = [
  { id: 'first', icon: '🎉', name: 'První úlovek', desc: 'Chyť první postavu', ok: l => l.length >= 1 },
  { id: 'five', icon: '🚏', name: 'Štamgast zastávky', desc: 'Chyť 5 postav', ok: l => l.length >= 5 },
  { id: 'twenty', icon: '🏆', name: 'Král konečné', desc: 'Chyť 20 postav', ok: l => l.length >= 20 },
  { id: 'album', icon: '👑', name: 'Plné album', desc: 'Chyť 40 různých postav', ok: (l, total) => new Set(l.map(c => c.pid).filter(Boolean)).size >= total },
  { id: 'epic', icon: '💜', name: 'Epická chvíle', desc: 'Chyť epickou postavu', ok: l => l.some(c => c.rarity === 'epický') },
  { id: 'legend', icon: '🌟', name: 'Živá legenda', desc: 'Chyť legendární postavu', ok: l => l.some(c => c.rarity === 'legendární') },
  { id: 'quiz', icon: '🧠', name: 'Dobrý posluchač', desc: 'Splň 3 kvízy z lore', ok: l => did(l, 'kviz') >= 3 },
  { id: 'talk', icon: '💬', name: 'Diplomat', desc: 'Splň 3 rozhovory', ok: l => did(l, 'talk') >= 3 },
  { id: 'fetch', icon: '🎁', name: 'Štědrá duše', desc: 'Daruj 3 dárky', ok: l => did(l, 'fetch') >= 3 },
  { id: 'tap', icon: '⚡', name: 'Rychlé prsty', desc: 'Splň 3 postřehy', ok: l => did(l, 'tap') >= 3 },
  { id: 'night', icon: '🌙', name: 'Noční linka', desc: 'Chyť někoho mezi 22. a 5. hodinou', ok: l => l.some(c => isNight(c.caught)) }
];
