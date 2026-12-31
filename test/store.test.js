import test from 'node:test';
import assert from 'node:assert/strict';
const mem = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) } });
const store = await import('../store.js');
const { GIFTS, PARTS, randomAnswers, distance, offset, randomInt, drawPerson } = await import('../game.js');
const { CAST } = await import('../cast.js');
const { avatar } = await import('../avatar.js');
const here = { lat: 50.0755, lng: 14.4378 };
test('náhoda a vzdálenosti drží meze', () => { for (let i = 0; i < 1000; i++) { const n = randomInt(80, 221), d = distance(here, offset(here, 45, 300)); assert.ok(n >= 80 && n < 221 && d > 44 && d < 301); } });
test('postavy jsou kompletní a každá vypadá jinak', () => {
  assert.equal(CAST.length, 40); assert.equal(new Set(CAST.map(c => c.pid)).size, 40);
  const looks = new Set();
  for (const c of CAST) {
    const svg = avatar(c.answers); assert.doesNotMatch(svg, /undefined|NaN/); looks.add(svg);
    for (const k of ['hat', 'outfit', 'color', 'item', 'mood', 'face']) assert.ok(Object.hasOwn(PARTS.find(p => p.id === k).o, c.answers[k]), `${c.name}: ${k}`);
    assert.equal(new Set(c.quiz.options).size, 3); assert.ok(c.lore.length > 40 && c.xp);
    for (const s of c.steps) assert.ok(s === 'kviz' || (s === 'talk' ? c.talk.options.length === 3 : c[s]), c.name);
  }
  assert.equal(looks.size, 40);
  for (const r of ['běžný', 'vzácný', 'epický', 'legendární']) assert.ok(CAST.some(c => c.rarity === r));
});
test('losování respektuje vzácnost', () => { let l = 0, b = 0; const noon = new Date(2026, 5, 1, 12).getTime(); for (let i = 0; i < 4000; i++) { const r = drawPerson(CAST, noon).rarity; l += r === 'legendární'; b += r === 'běžný'; } assert.ok(b > 1900 && l > 80 && l < 280, `${b} ${l}`); });
test('celé album přes všechny questy', () => {
  store.enter('Anna'); let now = new Date(2026, 5, 1, 12).getTime();
  assert.equal(store.spawn(here, now).wild.length, 8); assert.equal(store.spawn(here, now), null);
  const first = store.state().wild[0]; assert.throws(() => store.pass(first.id, here, now), /daleko/);
  store.fail(first.id, now); assert.throws(() => store.begin(first.id, first, now), /znovu/); store.begin(first.id, first, now + 61000);
  now += 61000;
  while (store.state().album < 40) {
    store.spawn(here, now); const c = store.state().wild[0]; let r;
    if (c.cool > now) now = c.cool + 1;
    do { store.begin(c.id, c, now); const w = store.state().wild.find(x => x.id === c.id);
      if (store.questOf(w) === 'fetch') assert.ok(GIFTS[w.fetch], w.name);
      r = store.pass(c.id, c, now); } while (!r.done);
  }
  const s = store.state(); assert.equal(s.caught.length, 40); assert.ok(s.badges.filter(b => b.id !== 'night').every(b => b.earned), JSON.stringify(s.badges.filter(b => !b.earned)));
  assert.equal(store.spawn(here, now + 1).wild.length, 8);
  const far = { lat: 49.2, lng: 16.6 }; assert.ok(store.spawn(far, now).wild.every(c => distance(far, c) < 301));
  store.setAvatar(randomAnswers()); assert.ok(store.state().avatar); assert.throws(() => store.setAvatar({}));
  store.enter('Bára'); assert.equal(store.state().caught.length, 0); store.wipe(); assert.equal(store.players().length, 1);
});
test('stará sbírka zůstane', () => {
  mem.set('catch-your-homie:v1', JSON.stringify({ active: 'p:x', profiles: { 'p:x': { name: 'Xxx', nextId: 3, characters: [{ id: 1, name: 'Drak', answers: randomAnswers(), rarity: 'epický', xp: 60, power: 'x', lore: 'y', caught: 5 }, { id: 2, name: 'Duch', answers: randomAnswers(), rarity: 'běžný', xp: 10, power: 'x', lore: 'y', caught: null, lat: 1, lng: 1 }] } } }));
  const s = store.state(); assert.equal(s.caught.length, 1); assert.equal(s.xp, 60); assert.equal(s.album, 0); assert.equal(store.spawn(here).wild.length, 8);
});
test('hráčské postavy nahradí smolaře od deseti', async () => {
  const { toPerson, FIELDS } = await import('../community.js');
  const row = i => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, look: randomAnswers(), first: i % 24, nick: i % 16, dream: i % 16, flop: i % 14, quirk: i % 14, quest: i % 3, rarity: ['běžný', 'vzácný', 'epický', 'legendární'][i % 4] });
  const rows = Array.from({ length: 12 }, (_, i) => row(i));
  assert.equal(toPerson({ ...rows[0], look: { ...rows[0].look, hat: 'constructor' } }), null); assert.equal(toPerson({ ...rows[0], dream: 99 }), null); assert.equal(toPerson({ ...rows[0], rarity: 'x' }), null);
  for (const l of Object.values(FIELDS)) assert.ok(l.length <= 100);
  for (const r of rows) { const p = toPerson(r); assert.equal(new Set(p.quiz.options).size, 3); assert.doesNotMatch(JSON.stringify(p), /undefined/); }
  mem.clear(); store.enter('Dan'); store.setPool(rows.slice(0, 9)); store.spawn(here); assert.equal(store.state().wild.length, 8);
  store.setPool(rows, [rows[0].id]); store.spawn(here); let w = store.state().wild;
  assert.ok(w.length === 8 && w.every(c => c.community && c.pid !== 'u:' + rows[0].id));
  const c = w.find(x => x.steps[0] !== 'fetch'); let r; do { store.begin(c.id, c); const q = store.state().wild.find(x => x.id === c.id); if (store.questOf(q) === 'fetch') assert.ok(GIFTS[q.fetch]); r = store.pass(c.id, c); } while (!r.done);
  store.setPool([]); assert.equal(store.state().caught[0].name, c.name);
  // účet: odeslání, sloučení na druhém zařízení, smazání jinde
  store.attach('uid-1'); const up = store.unsynced(); assert.equal(up.length, 1); assert.ok(!JSON.stringify(up).includes('lat')); store.markSynced([up[0].id]); assert.equal(store.unsynced().length, 0);
  mem.delete('catch-your-homie:v1'); store.attach('uid-1', 'Dan'); assert.equal(store.missing(up).length, 1);
  assert.equal(store.merge(up, rows, { name: 'Dan', avatar: null }).caught[0].name, c.name); assert.equal(store.merge(up, rows).caught.length, 1); assert.equal(store.merge([], []).caught.length, 0);
});
test('díly pro vlastní postavu se nakreslí', () => { for (let i = 0; i < 300; i++) assert.doesNotMatch(avatar(randomAnswers()), /undefined|NaN/); });
test('oslovená postava počká, i když hráč odejde', () => {
  store.enter('Chodec'); const now = Date.now(), away = { lat: here.lat + 0.02, lng: here.lng };
  const [a, b] = store.spawn(here, now).wild;
  assert.equal(store.meet(a.id, away, now), null); assert.throws(() => store.begin(a.id, away, now), /daleko/);
  assert.ok(store.meet(a.id, a, now).wild.find(c => c.id === a.id).met);
  const s = store.spawn(away, now); assert.ok(s.wild.some(c => c.id === a.id)); assert.ok(!s.wild.some(c => c.id === b.id)); assert.equal(s.wild.length, 9);
  store.begin(a.id, away, now); let r; do r = store.pass(a.id, away, now); while (!r.done);
  assert.equal(r.state.caught.length, 1);
  const c = r.state.wild[0]; store.meet(c.id, c, now); assert.ok(!store.spawn(away, now + 3 * 3600e3).wild.some(x => x.id === c.id));
});
