export function randomInt(min, max) {
  if (max === undefined) [min, max] = [0, min];
  return min + Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * (max - min));
}

// Každá otázka má pevné možnosti: postavy jsou vymyšlené bytosti, ne popisy skutečných lidí.
export const QUESTIONS = [
  { id: 'species', q: 'Co je to zač?', o: { kocour: 'Kocour', robot: 'Robot', duch: 'Duch', ufon: 'Ufon', houba: 'Houbák' } },
  { id: 'hat', q: 'Co má na hlavě?', o: { cylindr: 'Cylindr', kulich: 'Kulich', koruna: 'Korunu', hrnec: 'Hrnec', nic: 'Nic' } },
  { id: 'outfit', q: 'Co má na sobě?', o: { plast: 'Plášť', svetr: 'Pruhovaný svetr', oblek: 'Oblek', teplaky: 'Teplákovku', zupan: 'Župan' } },
  { id: 'color', q: 'Jakou má barvu oblečení?', o: { cervena: 'Červenou', modra: 'Modrou', zelena: 'Zelenou', fialova: 'Fialovou', zluta: 'Žlutou' } },
  { id: 'item', q: 'Co drží?', o: { rohlik: 'Rohlík', hulka: 'Hůlku', kyticka: 'Kytku', kafe: 'Kafe', ryba: 'Rybu' } },
  { id: 'mood', q: 'Jak se tváří?', o: { vesele: 'Vesele', drsne: 'Drsně', ospale: 'Ospale', podezrele: 'Podezřele', vydesene: 'Vyděšeně' } }
];

export const RARITIES = [
  { id: 'běžný', weight: 55, xp: 10 }, { id: 'vzácný', weight: 28, xp: 25 },
  { id: 'epický', weight: 13, xp: 60 }, { id: 'legendární', weight: 4, xp: 150 }
];

const pick = a => a[randomInt(a.length)];
const NAMES = ['Zdeněk', 'Bořivoj', 'Ctirad', 'Hugo', 'Oldřich', 'Kvido', 'Vendelín', 'Servác', 'Radovan', 'Ferdinand', 'Alfons', 'Mojmír'];
const TITLES = ['z Dvanáctky', 'Nepřestupný', 'z Konečné', 'Zpožděný', 'Noční linka', 'Bez Jízdenky', 'Náhradní Doprava', 'Třetí Zóna', 'Věčně Mimo', 'Pán Jízdních Řádů'];
const ORIGIN = {
  kocour: ['Vylezl z krabice od ztrát a nálezů a odmítl se vrátit.', 'Tvrdí, že má devět životů a na každý jinou lítačku.'],
  robot: ['Měl to být automat na jízdenky, ale získal vědomí i názory.', 'Sestavili ho ze tří semaforů a jednoho toustovače.'],
  duch: ['Straší v tramvaji, která byla zrušena roku 1974.', 'Čeká na spoj, který nikdy neexistoval, a nevadí mu to.'],
  ufon: ['Přiletěl dobýt Zemi, ale zasekl se na přestupu.', 'Jeho talíř dostal botičku, tak zatím zkoumá městskou dopravu.'],
  houba: ['Vyrostl přes noc za lavičkou a ráno už měl vlastní vizitky.', 'Pochází z prastarého rodu, který ovládá podhoubí celé čtvrti.']
};
const PAST = ['Kdysi vyhrál mistrovství světa v čekání.', 'V roce 1998 porazil revizora v šachu.', 'Tajně řídí všechny semafory a baví se tím.', 'Napsal třísetstránkovou báseň o eskalátorech.', 'Jako jediný ví, kam mizí páry ponožek.', 'Má doktorát z holubího práva.'];
const ITEM = {
  rohlik: ['Jeho rohlík je ve skutečnosti kompas.', 'Rohlíkem umí odemknout každé dveře.'], hulka: ['Hůlkou umí přivolat autobus, ale vždycky ten špatný.', 'Hůlku vyhrál v tombole a návod ztratil.'],
  kyticka: ['Jeho kytka mu radí s financemi.', 'Kytka roste, jen když někdo řekne vtip.'], kafe: ['Jeho kafe nevychladlo už od roku 2006.', 'Z kafe věští zpoždění na minutu přesně.'],
  ryba: ['Ryba je jeho právní zástupce.', 'Ryba tvrdí, že velí ona.']
};
const WEAK = ['Slabina: neodolá svařáku.', 'Slabina: bojí se turniketů.', 'Slabina: usne při hlášení stanic.', 'Slabina: věří každému letáku.', 'Slabina: neumí projít kolem kaluže.'];
const POWERS = ['Zastavení času na 4 vteřiny', 'Teleport o jednu zastávku', 'Neviditelnost pro revizory', 'Mluví s holuby', 'Předpověď deště', 'Nekonečná kapsa', 'Hypnotický pohled'];

export function validAnswers(a) {
  return !!a && typeof a === 'object' && QUESTIONS.every(q => typeof a[q.id] === 'string' && Object.hasOwn(q.o, a[q.id]));
}

export function createCharacter(a) {
  let roll = randomInt(100), rarity = RARITIES[0];
  for (const r of RARITIES) { if (roll < r.weight) { rarity = r; break; } roll -= r.weight; }
  return {
    name: `${pick(NAMES)} ${pick(TITLES)}`, rarity: rarity.id, xp: rarity.xp, power: pick(POWERS),
    lore: [pick(ORIGIN[a.species]), pick(PAST), pick(ITEM[a.item]), pick(WEAK)].join(' ')
  };
}

const R = 6371000, rad = d => d * Math.PI / 180;
export function distance(a, b) {
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
}
// Postava vždy uteče 80–220 m náhodným směrem, takže místo vzniku se nikam neukládá.
export function escapeFrom({ lat, lng }) {
  const d = randomInt(80, 221), t = rad(randomInt(360));
  const nlat = lat + d * Math.cos(t) / R * 180 / Math.PI;
  const nlng = lng + d * Math.sin(t) / (R * Math.cos(rad(lat))) * 180 / Math.PI;
  return { lat: nlat, lng: ((nlng + 540) % 360) - 180 };
}

export const CATCH_RADIUS = 40;
const uniq = (l, k) => new Set(l.map(c => c.answers[k])).size;
export const BADGES = [
  { id: 'first', icon: '🎉', name: 'První úlovek', desc: 'Chyť první postavu', ok: l => l.length >= 1 },
  { id: 'five', icon: '🚏', name: 'Štamgast zastávky', desc: 'Chyť 5 postav', ok: l => l.length >= 5 },
  { id: 'twenty', icon: '🏆', name: 'Král konečné', desc: 'Chyť 20 postav', ok: l => l.length >= 20 },
  { id: 'species', icon: '🧬', name: 'Úplný zvěřinec', desc: 'Chyť všech 5 druhů', ok: l => uniq(l, 'species') === 5 },
  { id: 'colors', icon: '🌈', name: 'Duha', desc: 'Chyť všech 5 barev', ok: l => uniq(l, 'color') === 5 },
  { id: 'epic', icon: '💜', name: 'Epická chvíle', desc: 'Chyť epickou postavu', ok: l => l.some(c => c.rarity === 'epický') },
  { id: 'legend', icon: '🌟', name: 'Živá legenda', desc: 'Chyť legendární postavu', ok: l => l.some(c => c.rarity === 'legendární') },
  { id: 'fish', icon: '🐟', name: 'Rybí advokát', desc: 'Chyť postavu s rybou', ok: l => l.some(c => c.answers.item === 'ryba') }
];
