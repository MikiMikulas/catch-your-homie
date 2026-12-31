// Celá hra běží v prohlížeči: profily, postavy i poloha zůstávají jen v tomhle zařízení.
import * as game from './game.js?v=4';
const KEY = 'catch-your-homie:v1', MAX_WILD = 15;
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.profiles) return d; } catch {} return { active: null, profiles: {} }; };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { throw new Error('Prohlížeč nedovolil uložit hru. Nemáš zapnuté anonymní okno?'); } };
const point = p => { if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lng)) throw new Error('Chybí platná poloha.'); return { lat: p.lat, lng: p.lng }; };
function current(d) { const p = d.active && Object.hasOwn(d.profiles, d.active) && d.profiles[d.active]; if (!p) throw new Error('Nejdřív si vyber hráče.'); return p; }
function view(p) {
  const all = [...p.characters].reverse(), caught = all.filter(c => c.caught), xp = caught.reduce((s, c) => s + c.xp, 0);
  return { user: p.name, created: p.created, xp, level: 1 + Math.floor(Math.sqrt(xp / 25)), wild: all.filter(c => !c.caught), caught,
    badges: game.BADGES.map(({ ok, ...b }) => ({ ...b, earned: ok(caught) })) };
}
export const state = () => { const d = load(); return d.active && Object.hasOwn(d.profiles, d.active) ? view(d.profiles[d.active]) : null; };
export const players = () => Object.values(load().profiles).map(p => { const { user, level, caught } = view(p); return { name: user, level, caught: caught.length }; });
export function enter(name) {
  if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) throw new Error('Přezdívka: 3–20 písmen, číslic, _ nebo -.');
  const d = load(), id = 'p:' + name.toLocaleLowerCase('cs');
  if (!Object.hasOwn(d.profiles, id)) d.profiles[id] = { name, created: Date.now(), nextId: 1, characters: [] };
  d.active = id; save(d); return view(d.profiles[id]);
}
export function leave() { const d = load(); d.active = null; save(d); }
export function wipe() { const d = load(); delete d.profiles[d.active]; d.active = null; save(d); }
export function create(here, answers, text) {
  const d = load(), p = current(d); here = point(here);
  if (!game.validAnswers(answers)) throw new Error('Postavě chybí nějaký díl.');
  if (p.characters.filter(c => !c.caught).length >= MAX_WILD) throw new Error(`Na útěku už je ${MAX_WILD} postav. Nejdřív nějakou chyť.`);
  const id = p.nextId++;
  p.characters.push({ id, answers: { ...answers }, ...game.createCharacter(answers, text), ...game.escapeFrom(here), caught: null });
  save(d); return { id, state: view(p) };
}
export function drop(id) { const d = load(), p = current(d); p.characters = p.characters.filter(c => c.id !== id); save(d); return view(p); }
export function capture(id, here) {
  const d = load(), p = current(d), c = p.characters.find(x => x.id === id);
  if (!c || c.caught) throw new Error('Tahle postava už není na útěku.');
  const m = game.distance(point(here), c);
  if (m > game.CATCH_RADIUS) throw new Error(`Jsi moc daleko, ještě ${Math.ceil(m - game.CATCH_RADIUS)} m.`);
  const before = new Set(view(p).badges.filter(b => b.earned).map(b => b.id));
  c.caught = Date.now(); save(d); // místo zůstává, ať je úlovek vidět na mapě
  const s = view(p); return { state: s, newBadges: s.badges.filter(b => b.earned && !before.has(b.id)) };
}
