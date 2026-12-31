// Celá hra běží v prohlížeči: profily, sbírka i poloha zůstávají jen v tomhle zařízení.
import * as game from './game.js?v=8';
import { CAST, byId } from './cast.js?v=8';
import { toPerson } from './community.js?v=8';
const POOL = 'catch-your-homie:pool', ENOUGH = 10; // od tolika hráčských postav se smolaři přestanou objevovat
const KEY = 'catch-your-homie:v1', COUNT = 8, NEAR = 300, FAR = 700, LIFE = 30 * 60000, COOLDOWN = 60000;
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.profiles) return d; } catch {} return { active: null, profiles: {} }; };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { throw new Error('Prohlížeč nedovolil uložit hru. Nemáš zapnuté anonymní okno?'); } };
const point = p => { if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lng)) throw new Error('Chybí platná poloha.'); return { lat: p.lat, lng: p.lng }; };
function current(d) { const p = d.active && Object.hasOwn(d.profiles, d.active) && d.profiles[d.active]; if (!p) throw new Error('Nejdřív si vyber hráče.'); return p; }
// Úlovky ze starší verze hry (bez pid) zůstávají ve sbírce tak, jak byly.
// Postava od hráče si s sebou nese řádek z databáze (row), takže jde zobrazit i bez internetu.
const person = c => byId.get(c.pid) || toPerson(c.row);
const full = c => { if (!c.pid) return c; const { row, ...rest } = c; return { ...person(c), ...rest, row }; };
let pool = { total: 0, rows: [], own: [] };
try { pool = { ...pool, ...JSON.parse(localStorage.getItem(POOL)) }; } catch {}
export function setPool(rows, own = pool.own) { pool = { total: rows.length, rows: rows.filter(toPerson), own }; try { localStorage.setItem(POOL, JSON.stringify(pool)); } catch {} }
export const poolRow = id => pool.rows.find(r => r.id === id);
export const community = () => ({ total: pool.total, enough: pool.total >= ENOUGH, need: ENOUGH });
function view(p) {
  const caught = p.characters.filter(c => c.caught && (!c.pid || person(c))).map(full).reverse(), xp = caught.reduce((s, c) => s + c.xp, 0);
  return { user: p.name, created: p.created, avatar: p.avatar || null, xp, level: 1 + Math.floor(Math.sqrt(xp / 25)),
    wild: (p.spawns || []).filter(person).map(full), caught, account: p.account || null, album: new Set(caught.map(c => c.pid).filter(Boolean)).size,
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
  const d = load(), p = current(d); p.avatar = { ...a }; p.avatarDirty = true; save(d); return view(p);
}
// Doplní lidi kolem hráče. Vrátí nový stav, nebo null, když se nic nezměnilo.
export function spawn(here, now = Date.now()) {
  const d = load(), p = current(d); here = point(here);
  const old = p.spawns || [], keep = old.filter(c => person(c) && (c.row || c.step || c.met || pool.total < ENOUGH) && c.until > now && (c.met || game.distance(here, c) < FAR));
  const near = keep.filter(c => game.distance(here, c) < FAR).length;
  const add = [], others = pool.rows.filter(r => !pool.own.includes(r.id)), rowOf = new Map(others.map(r => ['u:' + r.id, r]));
  const people = [...(pool.total < ENOUGH ? CAST : []), ...others.map(toPerson)];
  while (near + add.length < COUNT) {
    const out = new Set([...keep, ...add].map(c => c.pid)), have = new Set(p.characters.filter(c => c.caught).map(c => c.pid));
    const free = people.filter(x => !out.has(x.pid)); if (!free.length) break;
    const fresh = free.filter(x => !have.has(x.pid));
    const who = game.drawPerson(fresh.length ? fresh : free, now);
    add.push({ id: p.nextId++, pid: who.pid, ...(rowOf.has(who.pid) && { row: rowOf.get(who.pid) }), ...game.offset(here, 45, NEAR), until: now + LIFE + game.randomInt(LIFE), step: 0 });
  }
  if (!add.length && keep.length === old.length) return null;
  p.spawns = [...keep, ...add]; save(d); return view(p);
}
function target(p, id, here, now) {
  const c = p.spawns?.find(x => x.id === id);
  if (!c) throw new Error('Tenhle člověk už odešel.');
  const m = c.met ? 0 : game.distance(point(here), c);
  if (m > game.CATCH_RADIUS) throw new Error(`Jsi moc daleko, ještě ${Math.ceil(m - game.CATCH_RADIUS)} m.`);
  if (c.cool > now) throw new Error(`Zkus to znovu za ${Math.ceil((c.cool - now) / 1000)} s.`);
  return c;
}
export const questOf = c => person(c).steps[c.step];
// Oslovení v dosahu: quest pak jde dokončit odkudkoli, dokud postava neodejde.
export function meet(id, here, now = Date.now()) {
  const d = load(), p = current(d), c = p.spawns?.find(x => x.id === id);
  if (!c || c.met || game.distance(point(here), c) > game.CATCH_RADIUS) return null;
  c.met = true; c.until = Math.max(c.until, now + LIFE); save(d); return view(p);
}
export function begin(id, here, now = Date.now()) {
  const d = load(), p = current(d), c = target(p, id, here, now);
  c.met = true; c.until = Math.max(c.until, now + LIFE);
  save(d); return view(p);
}
export function fail(id, now = Date.now()) {
  const d = load(), p = current(d), c = p.spawns?.find(x => x.id === id);
  if (c) { c.cool = now + COOLDOWN; c.until = Math.max(c.until, now + 5 * COOLDOWN); save(d); } return view(p);
}
export function pass(id, here, now = Date.now()) {
  const d = load(), p = current(d), c = target(p, id, here, now), who = person(c);
  if (++c.step < who.steps.length) { save(d); return { done: false, state: view(p) }; }
  const before = new Set(view(p).badges.filter(b => b.earned).map(b => b.id));
  p.spawns = p.spawns.filter(x => x !== c);
  p.characters.push({ id: c.id, pid: c.pid, ...(c.row && { row: c.row }), uid: crypto.randomUUID(), lat: c.lat, lng: c.lng, quests: who.steps, caught: now }); save(d);
  const s = view(p); return { done: true, state: s, newBadges: s.badges.filter(b => b.earned && !before.has(b.id)) };
}
export function drop(id) { const d = load(), p = current(d); p.characters = p.characters.filter(c => c.id !== id); save(d); return view(p); }

// --- Účet: místní profil se propojí s účtem a úlovky se slévají podle uid. Poloha zůstává jen v zařízení. ---
export function attach(uid, name) {
  const d = load(), linked = Object.keys(d.profiles).find(k => d.profiles[k].account === uid), now = d.active && d.profiles[d.active];
  if (linked) d.active = linked;
  else if (now && !now.account) now.account = uid;
  else { d.active = 'a:' + uid; d.profiles[d.active] = { name, account: uid, created: Date.now(), nextId: 1, characters: [] }; }
  save(d); return view(d.profiles[d.active]);
}
export function unsynced() {
  const d = load(), p = current(d), list = p.characters.filter(c => c.caught && c.pid && !c.synced);
  list.forEach(c => c.uid ||= crypto.randomUUID()); save(d);
  return list.map(c => ({ id: c.uid, pid: c.pid, quests: c.quests || [], caught_at: new Date(c.caught).toISOString() }));
}
export function markSynced(ids) { const d = load(), p = current(d), set = new Set(ids); p.characters.forEach(c => { if (set.has(c.uid)) c.synced = true; }); save(d); }
export function missing(remote) { const have = new Set(current(load()).characters.map(c => c.uid)); return remote.filter(r => !have.has(r.id)); }
// remote = všechny úlovky ze serveru, rows = hráčské postavy k nim
export function merge(remote, rows, profile) {
  const d = load(), p = current(d), rowOf = new Map(rows.map(r => ['u:' + r.id, r])), ids = new Set(remote.map(r => r.id));
  p.characters = p.characters.filter(c => !c.synced || ids.has(c.uid));
  const have = new Set(p.characters.map(c => c.uid));
  for (const r of remote) if (!have.has(r.id)) {
    const c = { id: p.nextId++, uid: r.id, pid: r.pid, quests: r.quests, caught: Date.parse(r.caught_at), synced: true, ...(rowOf.has(r.pid) && { row: rowOf.get(r.pid) }) };
    if (person(c)) p.characters.push(c);
  }
  p.characters.sort((a, b) => (a.caught || 0) - (b.caught || 0));
  if (profile) { p.name = profile.name; if (!p.avatarDirty && game.validAnswers(profile.avatar)) p.avatar = profile.avatar; }
  save(d); return view(p);
}
export const avatarDirty = () => !!current(load()).avatarDirty;
export function avatarSaved() { const d = load(); current(d).avatarDirty = false; save(d); }
