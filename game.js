export function randomInt(min, max) {
  if (max === undefined) [min, max] = [0, min];
  return min + Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * (max - min));
}

// Knihovna dílů pro tvůrce. Postavy jsou smyšlené bytosti, ne podobizny skutečných lidí.
export const PARTS = [
  { id: 'species', name: 'Postava', o: { kocour: 'Kocour', robot: 'Robot', duch: 'Duch', ufon: 'Ufon', houba: 'Houbák', pes: 'Pes', zaba: 'Žabák', drak: 'Drak', kostlivec: 'Kostlivec', carodej: 'Čaroděj', upir: 'Upír', kaktus: 'Kaktus' } },
  { id: 'tint', name: 'Barva', o: { puvodni: 'Původní', ruzova: 'Růžová', modra: 'Modrá', fialova: 'Fialová', zlata: 'Zlatá', seda: 'Šedá' } },
  { id: 'mood', name: 'Výraz', o: { vesele: 'Veselý', drsne: 'Drsný', ospale: 'Ospalý', podezrele: 'Podezřívavý', vydesene: 'Vyděšený', nastvane: 'Naštvaný', zamilovane: 'Zamilovaný', mrka: 'Mrká', jazyk: 'Jazyk' } },
  { id: 'face', name: 'Obličej', o: { nic: 'Nic', bryle: 'Brýle', knir: 'Knír', paska: 'Páska', monokl: 'Monokl', nos: 'Klaunský nos', tvare: 'Tvářičky' } },
  { id: 'hat', name: 'Hlava', o: { nic: 'Nic', cylindr: 'Cylindr', kulich: 'Kulich', koruna: 'Koruna', hrnec: 'Hrnec', kovboj: 'Klobouk', kouzelnik: 'Kouzelnický', viking: 'Viking', sluchatka: 'Sluchátka', venec: 'Věnec', ksiltovka: 'Kšiltovka' } },
  { id: 'outfit', name: 'Oblečení', o: { plast: 'Plášť', svetr: 'Svetr', oblek: 'Oblek', teplaky: 'Tepláky', zupan: 'Župan', mikina: 'Mikina', brneni: 'Brnění', havaj: 'Havaj', namornik: 'Námořník', lacle: 'Lacláče' } },
  { id: 'color', name: 'Barva oblečení', o: { cervena: 'Červená', modra: 'Modrá', zelena: 'Zelená', fialova: 'Fialová', zluta: 'Žlutá', ruzova: 'Růžová', oranzova: 'Oranžová', tyrkys: 'Tyrkysová', cerna: 'Černá', bila: 'Bílá' } },
  { id: 'item', name: 'V ruce', o: { nic: 'Nic', rohlik: 'Rohlík', hulka: 'Hůlka', kyticka: 'Kytka', kafe: 'Kafe', ryba: 'Ryba', destnik: 'Deštník', kytara: 'Kytara', mec: 'Meč', zmrzlina: 'Zmrzlina', balonek: 'Balónek', jizdenka: 'Jízdenka' } }
];
export const NAME_MAX = 30, LORE_MAX = 300;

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
  houba: ['Vyrostl přes noc za lavičkou a ráno už měl vlastní vizitky.', 'Pochází z prastarého rodu, který ovládá podhoubí celé čtvrti.'],
  pes: ['Šel si pro klacek a vrátil se s vlastní firmou.', 'Hlídá zastávku, i když ho o to nikdo nežádal.'],
  zaba: ['Princezna ho políbila a on zůstal žabákem ze zásady.', 'Narodil se v kaluži, která nikdy nevyschla.'],
  drak: ['Místo zlata hlídá poklad z prošlých jízdenek.', 'Oheň plivat umí, ale jen na topinky.'],
  kostlivec: ['Vypadl ze skříně a zjistil, že venku je líp.', 'Na poslední spoj čekal trochu moc dlouho.'],
  carodej: ['Vyletěl z akademie kouzel, protože proměnil rektora v turniket.', 'Tři sta let hledá správné nástupiště.'],
  upir: ['Jezdí jen nočními linkami a má na to alergologické potvrzení.', 'Krev nesnáší, žije z rajčatové šťávy.'],
  kaktus: ['Utekl z parapetu a nikdy se neohlédl.', 'Objetí nabízí každému, zatím bez úspěchu.']
};
const PAST = ['Kdysi vyhrál mistrovství světa v čekání.', 'V roce 1998 porazil revizora v šachu.', 'Tajně řídí všechny semafory a baví se tím.', 'Napsal třísetstránkovou báseň o eskalátorech.', 'Jako jediný ví, kam mizí páry ponožek.', 'Má doktorát z holubího práva.'];
const ITEM = {
  rohlik: ['Jeho rohlík je ve skutečnosti kompas.', 'Rohlíkem umí odemknout každé dveře.'], hulka: ['Hůlkou umí přivolat autobus, ale vždycky ten špatný.', 'Hůlku vyhrál v tombole a návod ztratil.'],
  kyticka: ['Jeho kytka mu radí s financemi.', 'Kytka roste, jen když někdo řekne vtip.'], kafe: ['Jeho kafe nevychladlo už od roku 2006.', 'Z kafe věští zpoždění na minutu přesně.'],
  ryba: ['Ryba je jeho právní zástupce.', 'Ryba tvrdí, že velí ona.'],
  destnik: ['Pod jeho deštníkem prší pořád.', 'Deštník mu slouží jako padák i jako kancelář.'], kytara: ['Na kytaru umí jeden akord, ale zato všemi způsoby.', 'Jeho kytara ladí sama, ale jen v úterý.'],
  mec: ['Mečem krájí výhradně bábovku.', 'Meč vytáhl z květináče a je na to hrdý.'], zmrzlina: ['Jeho zmrzlina netaje, protože se ho bojí.', 'Zmrzlinu nese kamarádovi už od léta.'],
  balonek: ['Balónek je ve skutečnosti jeho šéf.', 'S balónkem jednou přeletěl celou Moravu.'], jizdenka: ['Jeho jízdenka platí i do minulosti.', 'Jízdenku si označil dvakrát, pro jistotu.'],
  nic: ['V rukou nic nemá, prý z daňových důvodů.', 'Ruce má volné, kdyby náhodou letěl rohlík.']
};
const WEAK = ['Slabina: neodolá svařáku.', 'Slabina: bojí se turniketů.', 'Slabina: usne při hlášení stanic.', 'Slabina: věří každému letáku.', 'Slabina: neumí projít kolem kaluže.'];
const POWERS = ['Zastavení času na 4 vteřiny', 'Teleport o jednu zastávku', 'Neviditelnost pro revizory', 'Mluví s holuby', 'Předpověď deště', 'Nekonečná kapsa', 'Hypnotický pohled'];

export function validAnswers(a) {
  return !!a && typeof a === 'object' && PARTS.every(q => typeof a[q.id] === 'string' && Object.hasOwn(q.o, a[q.id]));
}
export const randomAnswers = () => Object.fromEntries(PARTS.map(p => [p.id, pick(Object.keys(p.o))]));
export const randomName = () => `${pick(NAMES)} ${pick(TITLES)}`;
export const randomLore = a => [pick(ORIGIN[a.species]), pick(PAST), pick(ITEM[a.item]), pick(WEAK)].join(' ');
const clean = (s, max) => typeof s === 'string' ? [...s.replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '';

// Prázdné jméno nebo lore se vylosuje. Vzácnost a schopnost jsou vždy náhodné.
export function createCharacter(a, text = {}) {
  let roll = randomInt(100), rarity = RARITIES[0];
  for (const r of RARITIES) { if (roll < r.weight) { rarity = r; break; } roll -= r.weight; }
  const lore = clean(text.lore, LORE_MAX);
  return { name: clean(text.name, NAME_MAX) || randomName(), rarity: rarity.id, xp: rarity.xp, power: pick(POWERS), lore: lore || randomLore(a), ownLore: !!lore && !!text.ownLore };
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
  { id: 'species', icon: '🧬', name: 'Zvěřinec', desc: 'Chyť 5 různých druhů', ok: l => uniq(l, 'species') >= 5 },
  { id: 'allspecies', icon: '👑', name: 'Úplná sbírka', desc: 'Chyť všech 12 druhů', ok: l => uniq(l, 'species') >= 12 },
  { id: 'writer', icon: '📜', name: 'Spisovatel', desc: 'Chyť postavu s vlastním lore', ok: l => l.some(c => c.ownLore) },
  { id: 'colors', icon: '🌈', name: 'Duha', desc: 'Chyť 5 různých barev oblečení', ok: l => uniq(l, 'color') >= 5 },
  { id: 'epic', icon: '💜', name: 'Epická chvíle', desc: 'Chyť epickou postavu', ok: l => l.some(c => c.rarity === 'epický') },
  { id: 'legend', icon: '🌟', name: 'Živá legenda', desc: 'Chyť legendární postavu', ok: l => l.some(c => c.rarity === 'legendární') },
  { id: 'fish', icon: '🐟', name: 'Rybí advokát', desc: 'Chyť postavu s rybou', ok: l => l.some(c => c.answers.item === 'ryba') }
];
