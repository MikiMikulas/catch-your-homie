import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) } });
const store = await import('../store.js');
const { PARTS, randomAnswers, distance, randomInt } = await import('../game.js');
const answers = Object.fromEntries(PARTS.map(q => [q.id, Object.keys(q.o)[0]])), here = { lat: 50.0755, lng: 14.4378 };
test('náhoda drží meze', () => { for (let i = 0; i < 2000; i++) { const n = randomInt(80, 221); assert.ok(n >= 80 && n < 221); assert.ok(randomInt(3) < 3); } });
test('profil, tvorba, chycení, oddělení hráčů, smazání', () => {
  assert.equal(store.state(), null);
  assert.throws(() => store.enter('x')); assert.throws(() => store.create(here, answers));
  store.enter('Anna'); assert.throws(() => store.create({}, answers)); assert.throws(() => store.create(here, { ...answers, hat: 'constructor' }));
  const { id, state } = store.create(here, answers), c = state.wild[0], d = distance(here, c);
  assert.ok(d > 79 && d < 221); assert.throws(() => store.capture(id, here), /daleko/);
  const r = store.capture(id, c); assert.ok(r.newBadges.some(b => b.id === 'first')); assert.equal(r.state.caught[0].lat, undefined);
  store.enter('Bára'); assert.equal(store.state().caught.length, 0); assert.throws(() => store.capture(id, c));
  store.enter('anna'); assert.equal(store.state().caught.length, 1);
  for (let i = 0; i < 15; i++) store.create(here, answers); assert.throws(() => store.create(here, answers), /útěku/);
  store.wipe(); assert.equal(store.state(), null); assert.deepEqual(store.players(), [{ name: 'Bára', level: 1, caught: 0 }]);
});
test('vlastní jméno a lore', () => {
  store.enter('Cyril');
  const own = store.create(here, answers, { name: '  Pan   Kocour ', lore: 'x'.repeat(400), ownLore: true }).state.wild[0];
  assert.equal(own.name, 'Pan Kocour'); assert.equal(own.lore.length, 300);
  assert.ok(store.capture(own.id, own).newBadges.some(b => b.id === 'writer'));
  const rnd = store.create(here, answers, { name: ' ', lore: '', ownLore: true }).state.wild[0];
  assert.ok(rnd.name && rnd.lore && !rnd.ownLore);
});
test('každý díl knihovny se nakreslí', async () => {
  const { avatar } = await import('../avatar.js'), { randomLore } = await import('../game.js');
  for (const p of PARTS) { const seen = new Set();
    for (const k of Object.keys(p.o)) { const a = { ...answers, hat: 'nic', color: 'cervena', [p.id]: k }, svg = avatar(a); assert.doesNotMatch(svg, /undefined|NaN/); seen.add(svg); assert.ok(randomLore(a).length <= 300); assert.doesNotMatch(randomLore(a), /undefined/); }
    assert.equal(seen.size, Object.keys(p.o).length, p.id + ': dva díly vypadají stejně'); }
  for (let i = 0; i < 200; i++) assert.doesNotMatch(avatar(randomAnswers()), /undefined|NaN/);
  assert.ok(avatar({ species: 'kocour', hat: 'nic', outfit: 'svetr', color: 'modra', item: 'ryba', mood: 'vesele' }).includes('rect'));
});
