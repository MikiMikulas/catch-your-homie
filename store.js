// Celá hra běží v prohlížeči: profily, sbírka i poloha zůstávají jen v tomhle zařízení.
import * as game from './game.js?v=5';
import { CAST, byId } from './cast.js?v=5';
const KEY = 'catch-your-homie:v1', COUNT = 8, NEAR = 300, FAR = 700, LIFE = 30 * 60000, COOLDOWN = 60000;
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.profiles) return d; } catch {} return { active: null, profiles: {} }; };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { throw new Error('Prohlížeč nedovolil uložit hru. Nemáš zapnuté anonymní okno?'); } };
const point = p => { if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lng)) throw new Error('Chybí platná poloha.'); return { lat: p.lat, lng: p.lng }; };
function current(d) { const p = d.active && Object.hasOwn(d.profiles, d.active) && d.profiles[d.active]; if (!p) throw new Error('Nejdřív si vyber hráče.'); return p; }
// Úlovky ze starší verze hry (bez pid) zůstávají ve sbírce tak, jak byly.
const full = c => c.pid ? { ...byId.get(c.pid), ...c } : c;
function view(p) {
  const caught = p.characters.filter(c => c.caught && (!c.pid || byId.has(c.pid))).map(full).reverse(), xp = caught.reduce((s, c) => s + c.xp, 0);
  return { user: p.name, created: p.created, avatar: p.avatar || null, xp, level: 1 + Math.floor(Math.sqrt(xp / 25)),
    wild: (p.spawns || []).filter(c => byId.has(c.pid)).map(full), caught, album: new Set(caught.map(c => c.pid).filter(Boolean)).size,
    badges: game.BADGES.map(({ ok, ...b }) => ({ ...b, earned: ok(caught, CAST.length) })) };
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
export function setAvatar(a) {
  if (!game.validAnswers(a)) throw new Error('Postavě chybí nějaký díl.');
  const d = load(), p = current(d); p.avatar = { ...a }; save(d); return view(p);
}
// Doplní lidi kolem hráče. Vrátí nový stav, nebo null, když se nic nezměnilo.
export function spawn(here, now = Date.now()) {
  const d = load(), p = current(d); here = point(here);
  const old = p.spawns || [], keep = old.filter(c => byId.has(c.pid) && c.until > now && game.distance(here, c) < FAR);
  const add = [];
  while (keep.length + add.length < COUNT) {
    const out = new Set([...keep, ...add].map(c => c.pid)), have = new Set(p.characters.filter(c => c.caught).map(c => c.pid));
    const free = CAST.filter(x => !out.has(x.pid)), fresh = free.filter(x => !have.has(x.pid));
    const who = game.drawPerson(fresh.length ? fresh : free, now);
    add.push({ id: p.nextId++, pid: who.pid, ...game.offset(here, 45, NEAR), until: now + LIFE + game.randomInt(LIFE), step: 0 });
  }
  if (!add.length && keep.length === old.length) return null;
  p.spawns = [...keep, ...add]; save(d); return view(p);
}
function target(p, id, here, now) {
  const c = p.spawns?.find(x => x.id === id);
  if (!c) throw new Error('Tenhle člověk už odešel.');
  const m = game.distance(point(here), c);
  if (m > game.CATCH_RADIUS) throw new Error(`Jsi moc daleko, ještě ${Math.ceil(m - game.CATCH_RADIUS)} m.`);
  if (c.cool > now) throw new Error(`Zkus to znovu za ${Math.ceil((c.cool - now) / 1000)} s.`);
  return c;
}
export const questOf = c => byId.get(c.pid).steps[c.step];
export function begin(id, here, now = Date.now()) {
  const d = load(), p = current(d), c = target(p, id, here, now);
  c.until = Math.max(c.until, now + LIFE);
  if (questOf(c) === 'fetch' && !c.item) c.item = { ...game.offset(c, 45, 75), got: false };
  save(d); return view(p);
}
// Sebere věci, ke kterým hráč došel.
export function pickup(here) {
  const d = load(), p = current(d), got = (p.spawns || []).filter(c => c.item && !c.item.got && game.distance(point(here), c.item) <= game.PICKUP_RADIUS);
  if (!got.length) return null;
  got.forEach(c => c.item.got = true); save(d); return { state: view(p), got: got.map(full) };
}
export function fail(id, now = Date.now()) {
  const d = load(), p = current(d), c = p.spawns?.find(x => x.id === id);
  if (c) { c.cool = now + COOLDOWN; c.until = Math.max(c.until, now + 5 * COOLDOWN); save(d); } return view(p);
}
export function pass(id, here, now = Date.now()) {
  const d = load(), p = current(d), c = target(p, id, here, now), who = byId.get(c.pid);
  if (questOf(c) === 'fetch' && !c.item?.got) throw new Error('Ještě nemáš, co chtěl.');
  if (++c.step < who.steps.length) { save(d); return { done: false, state: view(p) }; }
  const before = new Set(view(p).badges.filter(b => b.earned).map(b => b.id));
  p.spawns = p.spawns.filter(x => x !== c);
  p.characters.push({ id: c.id, pid: c.pid, lat: c.lat, lng: c.lng, quests: who.steps, caught: now }); save(d);
  const s = view(p); return { done: true, state: s, newBadges: s.badges.filter(b => b.earned && !before.has(b.id)) };
}
export function drop(id) { const d = load(), p = current(d); p.characters = p.characters.filter(c => c.id !== id); save(d); return view(p); }
