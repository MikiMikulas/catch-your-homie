import { avatar, pixelIcon } from './avatar.js?v=8';
import { PARTS, partsFor, CATCH_RADIUS as radius, randomAnswers, GIFTS } from './game.js?v=8';
import { CAST } from './cast.js?v=8';
import * as cloud from './cloud.js?v=8';
import { FIELDS, loreOf, nameOf } from './community.js?v=8';
import * as store from './store.js?v=8';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let state, map, me, pos, watch, manual = false, openWild = null, markers = [], timer;
const dialog = $('dialog');

const toastEl = $('toast');
// Otevřený dialog překrývá zbytek stránky, takže hláška musí být uvnitř něj.
function toast(t) { (dialog.open ? dialog : document.body).append(toastEl); toastEl.textContent = t; clearTimeout(timer); timer = setTimeout(() => toastEl.textContent = '', 4000); }
const act = fn => async e => { const b = e?.currentTarget; if (b?.disabled) return; if (b) b.disabled = true; try { await fn(e); } catch (x) { toast(x.message); } finally { if (b) b.disabled = false; } };
function show(html) { openWild = null; dialog.innerHTML = `<div class="sheet">${html}</div>`; if (!dialog.open) dialog.showModal(); }
const on = (sel, fn) => dialog.querySelector(sel)?.addEventListener('click', fn);
const dist = c => pos && !c.caught && Number.isFinite(c.lat) ? map.distance([pos.lat, pos.lng], [c.lat, c.lng]) : Infinity;

function render() {
  $('who').textContent = state.user; $('level').textContent = `Úroveň ${state.level} · ${state.xp} XP`;
  const lo = 25 * (state.level - 1) ** 2, hi = 25 * state.level ** 2;
  $('xp').style.width = `${(state.xp - lo) / (hi - lo) * 100}%`;
  const have = new Map(); state.caught.forEach(c => c.pid && have.set(c.pid, [...(have.get(c.pid) || []), c]));
  const old = state.caught.filter(c => !c.pid), made = state.caught.filter((c, i, l) => c.community && l.findIndex(x => x.pid === c.pid) === i), { enough } = store.community();
  const cast = CAST.filter(p => !enough || have.has(p.pid));
  const card = (c, n = 1) => `<button class="card" data-id="${c.id}">${avatar(c.answers)}<b>${esc(c.name)}</b><span class="rar" data-r="${c.rarity}">${c.rarity}${n > 1 ? ` ×${n}` : ''}</span></button>`;
  $('collection').innerHTML = `${made.length || enough ? `<h2>Od hráčů (${made.length})</h2>${made.length ? `<div class="grid">${made.map(c => card(c, have.get(c.pid).length)).join('')}</div>` : '<p>Zatím nikdo. Dojdi za někým z okolí.</p>'}` : ''}<h2 class="${made.length || enough ? 'old' : ''}">Smolaři (${cast.filter(p => have.has(p.pid)).length}/${CAST.length})</h2>${enough ? '<p>Smolaři už odešli, město patří postavám od hráčů.</p>' : ''}<div class="grid">${cast.map(p => have.has(p.pid) ? card(have.get(p.pid)[0], have.get(p.pid).length) : `<div class="card unknown">${avatar(p.answers)}<b>???</b><span class="rar" data-r="${p.rarity}">${p.rarity}</span></div>`).join('')}</div>${old.length ? `<h2 class="old">Starší úlovky (${old.length})</h2><div class="grid">${old.map(c => card(c)).join('')}</div>` : ''}`;
  $('collection').querySelectorAll('[data-id]').forEach(b => b.onclick = () => detail(state.caught.find(c => c.id == b.dataset.id)));
  $('badges').innerHTML = `<h2>Odznaky (${state.badges.filter(b => b.earned).length}/${state.badges.length})</h2><div class="grid">${state.badges.map(b => `<div class="badge ${b.earned ? '' : 'locked'}"><i>${pixelIcon(b.icon)}</i><b>${b.name}</b><small>${b.earned ? 'Získáno' : b.desc}</small></div>`).join('')}</div>`;
  profile(); nearby();
  pins();
}
const RARITY = ['běžný', 'vzácný', 'epický', 'legendární'];
const playerList = () => store.players().map(p => `<button type="button" class="player" data-player="${esc(p.name)}"><b>${esc(p.name)}</b><span>Úroveň ${p.level} · ${p.caught} chyceno</span></button>`).join('');
function profile() {
  const { caught, wild, badges } = state, best = [...caught].sort((a, b) => b.xp - a.xp)[0];
  const next = 25 * state.level ** 2 - state.xp;
  const stats = [[state.level, 'Úroveň'], [state.xp, 'XP celkem'], [caught.length, 'Chyceno'], [wild.length, 'V okolí'], [`${badges.filter(b => b.earned).length}/${badges.length}`, 'Odznaky'], [state.album, 'Různých']];
  const others = store.players().length > 1;
  $('profile').innerHTML = `<h2>${esc(state.user)}</h2><button class="player" id="editMe">${state.avatar ? avatar(state.avatar) : ''}<b>${state.avatar ? 'Upravit moji postavu' : 'Vytvořit moji postavu'}</b></button><p>${state.created ? `Hraje od ${new Date(state.created).toLocaleDateString('cs-CZ')}. ` : ''}Do další úrovně chybí ${next} XP.</p>
    <div class="stats">${stats.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    <h3>Úlovky podle vzácnosti</h3><div class="rarities">${RARITY.map(r => `<span class="rar" data-r="${r}">${r}: ${caught.filter(c => c.rarity === r).length}</span>`).join('')}</div>
    <h3>Nejcennější úlovek</h3>${best ? `<button class="player" id="best">${avatar(best.answers)}<b>${esc(best.name)}</b><span class="rar" data-r="${best.rarity}">${best.rarity}</span></button>` : '<p>Zatím žádný. Dojdi za někým z okolí a splň jeho quest.</p>'}
    <h3>Účet</h3><div id="cloud"></div>
    <h3>Moje postavy ve hře</h3><div id="made"></div>
    <h3>Hráči v tomhle zařízení</h3><div class="players">${playerList()}</div>${others ? '<small>Klepnutím hráče přepneš.</small>' : ''}
    <div class="account"><button id="logout">Nový hráč</button><button id="wipe" class="danger">Smazat z telefonu</button></div>
    <button id="privacy">Jaké údaje se ukládají</button>`;
  cloudBox(); $('privacy').onclick = privacy;
  $('editMe').onclick = editor;
  if (best) $('best').onclick = () => detail(best);
  $('profile').querySelectorAll('[data-player]').forEach(b => {
    if (b.dataset.player === state.user) { b.classList.add('on'); b.setAttribute('aria-current', 'true'); }
    b.onclick = act(() => { if (b.dataset.player !== state.user) { store.enter(b.dataset.player); location.reload(); } });
  });
  $('logout').onclick = act(() => { store.leave(); location.reload(); });
  $('wipe').onclick = () => {
    show(`<h2>Smazat hráče z telefonu?</h2><p>${state.account ? 'Z tohohle zařízení zmizí. Co je uložené v účtu, se po přihlášení vrátí.' : 'Zmizí i všechny postavy a odznaky. Nejde to vrátit.'}</p><div class="row"><button id="no">Nechat</button><button id="yes" class="danger">Smazat</button></div>`);
    on('#no', () => dialog.close()); on('#yes', act(async () => { if (online()) await cloud.signOut(); store.wipe(); location.reload(); }));
  };
}
const meIcon = () => state.avatar ? L.divIcon({ className: 'pin mine', html: avatar(state.avatar), iconSize: [48, 48] }) : L.divIcon({ className: 'me', iconSize: [20, 20] });
function pins() {
  markers.forEach(m => m.remove());
  const add = (p, size, cls, html, title, click, z = 0) => L.marker([p.lat, p.lng], { title, alt: title, zIndexOffset: z, icon: L.divIcon({ className: `pin ${cls}`, html, iconSize: [size, size] }) }).addTo(map).on('click', click);
  // Lidé v okolí jsou první, setPos podle toho mění jejich zvýraznění.
  markers = [...state.wild.map(c => add(c, 54, dist(c) <= radius ? 'near' : '', avatar(c.answers), c.name, () => detail(state.wild.find(x => x.id === c.id) || c))),
    ...state.caught.filter(c => Number.isFinite(c.lat)).map(c => add(c, 40, 'caught', avatar(c.answers), c.name, () => detail(c), -1000))];
  me?.setIcon(meIcon());
}
function nearby() {
  const list = [...state.wild].sort((a, b) => dist(a) - dist(b));
  $('nearby').innerHTML = `<h2>V okolí</h2>${pos ? `<div class="players">${list.map(c => `<button class="player" data-id="${c.id}">${avatar(c.answers)}<b>${esc(c.name)}</b><span>${Math.round(dist(c))} m<br>${c.rarity}</span></button>`).join('')}</div><small>Lidé se po půl hodině až hodině střídají. V noci je větší šance na legendární.</small>` : '<p>Nejdřív potřebuju tvou polohu. Povol GPS nebo klepni do mapy.</p>'}`;
  $('nearby').querySelectorAll('[data-id]').forEach(b => b.onclick = () => detail(state.wild.find(c => c.id == b.dataset.id)));
}
function refreshOpen() {
  if (!openWild || !dialog.open) return;
  dialog.querySelector('#dist').textContent = distText(openWild);
  dialog.querySelector('#quest').disabled = !ready(openWild);
}
function setPos(p) {
  const first = !pos; pos = p;
  if (!me) me = L.marker([p.lat, p.lng], { interactive: false, alt: 'Ty', zIndexOffset: 1000, icon: meIcon() }).addTo(map);
  me.setLatLng([p.lat, p.lng]);
  if (first) map.setView([p.lat, p.lng], 17);
  $('center').hidden = false;
  try {
    const fresh = store.spawn(p); if (fresh) state = fresh;
    if (first || fresh) render();
  } catch (x) { toast(x.message); }
  state.wild.forEach((c, i) => markers[i]?.getElement()?.classList.toggle('near', inReach(c)));
  if (!$('nearby').hidden) nearby();
  if (openWild) openWild = meet(openWild);
  refreshOpen();
}
function startGps() {
  const fallback = e => {
    if (pos) { if (!manual) $('gps').textContent = 'GPS se na chvíli ztratila…'; return; }
    manual = true; $('gps').textContent = `${e?.code === 1 ? 'Poloha je zakázaná, povol ji v nastavení prohlížeče.' : 'GPS není dostupná.'} Nebo klepni do mapy, kde jsi.`;
  };
  if (!navigator.geolocation || !isSecureContext) return fallback();
  $('gps').textContent = 'Hledám GPS…';
  watch = navigator.geolocation.watchPosition(p => {
    const jump = manual && pos; manual = false;
    $('gps').textContent = p.coords.accuracy > 60 ? `Slabý signál GPS, přesnost ${Math.round(p.coords.accuracy)} m.` : '';
    setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
    if (jump) map.setView([pos.lat, pos.lng], 17);
  }, fallback, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
}
const LABEL = { kviz: 'Kvíz', talk: 'Rozhovor', fetch: 'Dárek', tap: 'Postřeh' };
const cooling = c => Math.ceil(((c.cool || 0) - Date.now()) / 1000);
const inReach = c => c.met || dist(c) <= radius;
const ready = c => inReach(c) && cooling(c) <= 0;
const distText = c => {
  const d = dist(c);
  if (!pos) return 'Nejdřív potřebuju tvou polohu.';
  if (!inReach(c)) return `Vzdálenost ${Math.round(d)} m, quest začne do ${radius} m.`;
  return cooling(c) > 0 ? `Zkus to znovu za ${cooling(c)} s.` : c.met ? 'Už se znáte. Quest dokončíš i cestou, nemusíš čekat na místě.' : 'Jsi dost blízko!';
};
// Kdo je otevřený a v dosahu, ten počká, i když hráč jde dál.
function meet(c) {
  const s = pos && !c.caught && !c.met && store.meet(c.id, pos);
  if (s) state = s;
  return state.wild.find(x => x.id === c.id) || c;
}
function detail(c) {
  if (!c.caught) c = meet(c);
  const wild = !c.caught, q = wild && store.questOf(c), n = c.steps?.length || 1;
  show(`${avatar(c.answers)}<div><h2>${esc(c.name)}</h2><span class="rar" data-r="${c.rarity}">${c.rarity} · ${c.xp} XP</span></div><p>${esc(c.lore)}</p>${wild ? `<p><b>Quest${n > 1 ? ` ${c.step + 1}/${n}` : ''}:</b> ${LABEL[q]}</p><p><b id="dist">${distText(c)}</b></p>` : ''}${Number.isFinite(c.lat) ? '<button id="where">Ukázat na mapě</button>' : ''}<div class="row"><button id="close">Zavřít</button>${wild ? `<button id="quest" class="primary" ${ready(c) ? '' : 'disabled'}>Splnit quest</button>` : '<button id="drop" class="danger">Pustit</button>'}</div>`);
  if (wild) openWild = c;
  on('#where', () => { dialog.close(); tab('map'); map.setView([c.lat, c.lng], 18); });
  on('#close', () => dialog.close());
  on('#drop', () => {
    show(`<h2>Pustit úlovek?</h2><p>${esc(c.name)} zmizí ze sbírky i s XP.</p><div class="row"><button id="no">Nechat</button><button id="yes" class="danger">Pustit</button></div>`);
    on('#no', () => detail(c)); on('#yes', act(async () => { if (c.synced) { if (!online()) throw new Error('Nejdřív se přihlas k účtu, ve kterém je uložený.'); await cloud.removeCatch(c.uid); } state = store.drop(c.id); dialog.close(); render(); }));
  });
  on('#quest', act(() => quest(c.id)));
}
function quest(id) {
  state = store.begin(id, pos); render();
  const c = state.wild.find(x => x.id === id), type = store.questOf(c);
  if (type === 'kviz') return choose(c, c.quiz.q, c.quiz.options);
  if (type === 'talk') return choose(c, c.talk.say, c.talk.options);
  if (type === 'tap') return tapGame(c);
  const other = Object.keys(GIFTS).filter(k => k !== c.fetch).sort(() => Math.random() - 0.5).slice(0, 3);
  choose(c, `„${GIFTS[c.fetch].hint}“`, [c.fetch, ...other].map(k => GIFTS[k].name), [c.fetch, ...other].map(k => GIFTS[k].icon));
}
// První možnost je správná, na obrazovce se pořadí zamíchá.
function choose(c, question, options, icons) {
  const order = options.map((t, i) => ({ t, i, r: Math.random() })).sort((a, b) => a.r - b.r);
  show(`${avatar(c.answers)}<h2 class="say">${esc(question)}</h2>${icons ? '<p>Co daruješ?</p>' : ''}<div class="answers${icons ? ' gifts' : ''}">${order.map(o => `<button data-i="${o.i}">${icons ? pixelIcon(icons[o.i]) : ''}${esc(o.t)}</button>`).join('')}</div>`);
  dialog.querySelectorAll('[data-i]').forEach(b => b.onclick = act(() => b.dataset.i === '0' ? win(c) : lose(c, icons ? 'Tenhle dárek se netrefil.' : 'Tohle nebylo ono.')));
}
function tapGame(c) {
  let hits = 0, misses = 0, zone, start = performance.now();
  show(`${avatar(c.answers)}<h2>${esc(c.tap)}</h2><p>Klepni, když je značka v zeleném. Potřebuješ 3 zásahy, 3× minout znamená konec.</p><div class="track"><i class="zone"></i><i class="mark"></i></div><p id="score" role="status"></p><button id="tap" class="primary">Teď!</button>`);
  const track = dialog.querySelector('.track'), mark = track.querySelector('.mark'), area = track.querySelector('.zone');
  const at = t => { const x = (t - start) / (1500 - hits * 250) % 2; return (x < 1 ? x : 2 - x) * 100; };
  const next = () => { zone = 10 + Math.random() * 60; area.style.left = `${zone}%`; dialog.querySelector('#score').textContent = `Zásahy ${hits}/3 · Minuto ${misses}/3`; };
  const frame = () => { if (!track.isConnected || !dialog.open) return; mark.style.left = `${at(performance.now())}%`; requestAnimationFrame(frame); };
  next(); frame();
  on('#tap', act(() => {
    const x = at(performance.now());
    if (x >= zone - 2 && x <= zone + 22) hits++; else misses++;
    if (hits === 3) return win(c);
    if (misses === 3) return lose(c, 'Těsně vedle.');
    start = performance.now(); next();
  }));
}
function lose(c, why) {
  state = store.fail(c.id); render();
  show(`${avatar(c.answers)}<h2>Nevyšlo to</h2><p>${why} ${esc(c.name)} ti dá další šanci za minutu.</p><button id="ok" class="primary">Zkusím to znovu</button>`);
  on('#ok', () => detail(state.wild.find(x => x.id === c.id) || c));
}
function win(c) {
  const r = store.pass(c.id, pos); state = r.state; render();
  if (!r.done) {
    const now = state.wild.find(x => x.id === c.id);
    show(`${avatar(c.answers)}<h2>Splněno ${now.step}/${c.steps.length}</h2><p>${esc(c.name)} má ještě jedno přání: ${LABEL[store.questOf(now)]}.</p><button id="ok" class="primary">Pokračovat</button>`);
    return on('#ok', act(() => quest(c.id)));
  }
  sync();
  show(`${avatar(c.answers)}<h2>Chyceno! +${c.xp} XP</h2><p>${esc(c.name)} je ve tvém albu.</p>${r.newBadges.map(b => `<div class="badge"><i>${pixelIcon(b.icon)}</i><b>Nový odznak: ${b.name}</b></div>`).join('')}<button id="ok" class="primary">Paráda</button>`);
  on('#ok', () => dialog.close());
}
// Knihovna dílů. done(a) dostane hotovou postavu.
function library(a, action, done) {
  let part = PARTS[0];
  show(`<div id="preview"></div><div class="tabs"></div><div class="parts"></div><div class="row"><button id="cancel">Zrušit</button><button id="random">Náhodně</button><button id="next" class="primary">${action}</button></div>`);
  dialog.scrollTop = 0;
  const box = dialog.querySelector('.parts'), tabs = dialog.querySelector('.tabs');
  const draw = () => {
    const parts = partsFor(a); if (!parts.includes(part)) part = parts[0];
    dialog.querySelector('#preview').innerHTML = avatar(a);
    const x = tabs.scrollLeft, y = box.scrollTop;
    tabs.innerHTML = parts.map(p => `<button data-part="${p.id}" aria-pressed="${p === part}" class="${p === part ? 'on' : ''}">${p.name}</button>`).join('');
    box.innerHTML = Object.entries(part.o).map(([k, v]) => `<button data-k="${k}" aria-pressed="${a[part.id] === k}" class="${a[part.id] === k ? 'on' : ''}">${avatar({ ...a, [part.id]: k })}${v}</button>`).join('');
    tabs.scrollLeft = x; box.scrollTop = y;
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => { part = PARTS.find(p => p.id === b.dataset.part); box.scrollTop = 0; draw(); tabs.querySelector('.on').scrollIntoView({ inline: 'center', block: 'nearest' }); });
    box.querySelectorAll('button').forEach(b => b.onclick = () => { a = { ...a, [part.id]: b.dataset.k }; draw(); box.querySelector('.on')?.focus({ preventScroll: true }); });
  };
  on('#cancel', () => dialog.close()); on('#random', () => { a = randomAnswers(); draw(); }); on('#next', act(() => done(a)));
  draw();
}
const editor = () => library({ ...randomAnswers(), ...state.avatar }, 'Uložit', a => { state = store.setAvatar(a); dialog.close(); render(); sync(); });
const FIELD_NAME = { first: 'Jméno', nick: 'Přezdívka', dream: 'Velký sen', flop: 'Jak to dopadlo', quirk: 'Zvláštnost', quest: 'Quest' };
// Nová postava pro všechny hráče. Místo vytvoření se nikam neposílá.
function publish() {
  if (!online()) return account('signup');
  const rnd = () => Object.fromEntries(Object.entries(FIELDS).map(([k, l]) => [k, Math.floor(Math.random() * l.length)]));
  let text = rnd();
  const story = a => {
    show(`<div id="preview">${avatar(a)}</div><h2 id="cName"></h2><p id="cLore"></p>${Object.entries(FIELDS).map(([k, l]) => `<label>${FIELD_NAME[k]}<select data-f="${k}">${l.map((v, i) => `<option value="${i}">${esc(Array.isArray(v) ? v[0] : v)}</option>`).join('')}</select></label>`).join('')}<small>Postava se bude objevovat všem hráčům na náhodných místech. Tvoje poloha ani jméno u ní nebudou.</small><div class="row"><button id="back">Zpět</button><button id="dice">Vylosovat</button><button id="go" class="primary">Poslat do hry</button></div>`);
    dialog.scrollTop = 0;
    const fill = () => { dialog.querySelectorAll('[data-f]').forEach(e => e.value = text[e.dataset.f]); dialog.querySelector('#cName').textContent = nameOf(text); dialog.querySelector('#cLore').textContent = loreOf(text); };
    dialog.querySelectorAll('[data-f]').forEach(e => e.onchange = () => { text[e.dataset.f] = Number(e.value); fill(); });
    fill();
    on('#back', () => library(a, 'Dál', story)); on('#dice', () => { text = rnd(); fill(); });
    on('#go', act(async () => {
      const look = Object.fromEntries(PARTS.map(p => [p.id, a[p.id]])), r = await cloud.publish({ look, ...text });
      show(`${avatar(look)}<h2>${esc(nameOf(r))} je ve hře!</h2><span class="rar" data-r="${esc(r.rarity)}">${esc(r.rarity)}</span><p>Ostatním se začne objevovat v okolí. V Profilu uvidíš, kolikrát ji někdo chytil.</p><button id="ok" class="primary">Paráda</button>`);
      on('#ok', () => dialog.close()); await refreshPool();
    }));
  };
  library(randomAnswers(), 'Dál', story);
}
const online = () => { const s = cloud.session(); return !!s && s.uid === state?.account; };
let cloudReady = false, mine = null, syncing = Promise.resolve(), syncNote = '';
async function refreshPool() {
  try {
    const rows = await cloud.pool(); cloudReady = true;
    if (online()) mine = await cloud.mine();
    store.setPool(rows, mine?.map(m => m.id));
    if (state && pos) { const s = store.spawn(pos); if (s) state = s; }
    if (state) render();
  } catch { if (state) cloudBox(); }
}
// Pošle nové úlovky, stáhne úlovky z ostatních zařízení. Bez internetu se zkusí příště.
function sync() {
  if (!online()) return syncing;
  const uid = state.account;
  return syncing = syncing.then(async () => {
    if (!online() || state.account !== uid) return;
    try {
      const profile = await cloud.getProfile();
      if (!profile || store.avatarDirty()) { await cloud.saveProfile({ name: profile?.name || state.user, avatar: state.avatar || profile?.avatar || null }); store.avatarSaved(); }
      const up = store.unsynced();
      for (let i = 0; i < up.length; i += 200) { const part = up.slice(i, i + 200); await cloud.addCatches(part); store.markSynced(part.map(c => c.id)); }
      const remote = await cloud.getCatches(), ids = [...new Set(store.missing(remote).filter(c => /^u:[0-9a-f-]{36}$/.test(c.pid)).map(c => c.pid.slice(2)))];
      state = store.merge(remote, await cloud.rows(ids), profile); syncNote = 'Sbírka je uložená v účtu.';
    } catch (e) { syncNote = `Neuloženo: ${e.message} Zkusí se to znovu.`; }
    render();
  });
}
function cloudBox() {
  const box = $('cloud'), made = $('made'), s = cloud.session(), { total, enough, need } = store.community(); if (!box) return;
  if (!cloudReady && !s) { box.innerHTML = '<p>Účty zatím nejsou dostupné. Sbírka je uložená jen v tomhle telefonu.</p>'; made.innerHTML = '<p>Tvorba postav pro ostatní se zapne spolu s účty.</p>'; return; }
  box.innerHTML = online() ? `<p>${esc(s.email)}<br><small>${esc(syncNote || 'Ukládám…')}</small></p><div class="row"><button id="signOut">Odhlásit</button><button id="deleteAccount" class="danger">Smazat účet</button></div>`
    : `<p>${state.account ? 'Účet je odhlášený, nové úlovky se zatím ukládají jen sem.' : 'Bez účtu je sbírka jen v tomhle telefonu.'}</p><div class="row"><button id="login">Přihlásit se</button>${state.account ? '' : '<button id="signup" class="primary">Založit účet</button>'}</div>`;
  made.innerHTML = `<p>${enough ? `Ve hře je ${total} postav od hráčů.` : `Od hráčů je ve hře ${total} z ${need} postav. Do té doby se objevují i smolaři.`}</p>${online() && mine?.length ? `<div class="players">${mine.map(m => { const r = store.poolRow(m.id); return r ? `<div class="player made">${avatar(r.look)}<b>${esc(nameOf(r))}</b><span>chyceno ${Number(m.caught)}×</span></div>` : ''; }).join('')}</div>` : ''}<button id="publish" class="primary">Vytvořit postavu pro ostatní</button>`;
  const click = (id, fn) => { if ($(id)) $(id).onclick = fn; };
  click('login', () => account('login')); click('signup', () => account('signup')); click('publish', publish);
  click('signOut', act(async () => { await sync(); await cloud.signOut(); store.leave(); location.reload(); }));
  click('deleteAccount', () => {
    show('<h2>Smazat účet?</h2><p>Smaže se e-mail, přezdívka, postava i celá sbírka ze serveru a z tohohle telefonu. Nejde to vrátit. Postavy, které jsi poslal do hry, zůstanou bez vazby na tebe.</p><div class="row"><button id="no">Nechat</button><button id="yes" class="danger">Smazat účet</button></div>');
    on('#no', () => dialog.close()); on('#yes', act(async () => { await cloud.deleteAccount(); store.wipe(); location.reload(); }));
  });
}
function account(mode) {
  const up = mode === 'signup';
  show(`<form id="accountForm" class="sheet"><h2>${up ? 'Založit účet' : 'Přihlásit se'}</h2><p>${up ? 'Sbírka se uloží a najdeš ji na každém zařízení.' : 'Stáhne se ti sbírka uložená v účtu.'}</p><label>E-mail<input id="email" type="email" autocomplete="email" required maxlength="200"></label><label>Heslo<input id="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" required minlength="8" maxlength="72"></label><p id="accountError" class="error" role="alert"></p><button id="send" class="primary">${up ? 'Založit účet' : 'Přihlásit se'}</button><button type="button" id="swap">${up ? 'Už účet mám' : 'Ještě účet nemám'}</button><button type="button" id="info">Jaké údaje se ukládají</button><button type="button" id="cancel">Zrušit</button></form>`);
  on('#swap', () => account(up ? 'login' : 'signup')); on('#info', privacy); on('#cancel', () => dialog.close());
  dialog.querySelector('#accountForm').onsubmit = async e => {
    e.preventDefault(); const f = e.currentTarget, b = f.querySelector('#send'), err = f.querySelector('#accountError'); if (b.disabled) return; b.disabled = true; err.textContent = '';
    try {
      const s = await cloud[up ? 'signUp' : 'signIn'](f.querySelector('#email').value.trim(), f.querySelector('#password').value);
      const name = up ? null : (await cloud.getProfile())?.name;
      state = store.attach(s.uid, name || state?.user || 'Hrac'); location.reload();
    } catch (x) { err.textContent = x.message; b.disabled = false; }
  };
}
function privacy() {
  show(`<h2>Jaké údaje se ukládají</h2><p><b>Bez účtu:</b> všechno je jen v tomhle telefonu.</p><p><b>S účtem</b> se na server (Supabase) uloží e-mail, zašifrovaný otisk hesla, přezdívka, tvoje postava a seznam úlovků s časem.</p><p><b>Postavy pro ostatní:</b> všichni uvidí jejich vzhled, jméno a lore, ale ne kdo je vytvořil.</p><p><b>Poloha</b> se na server hry neposílá. OpenStreetMap ale vidí, jakou část mapy si prohlížíš.</p><p>Účet i s daty smažeš v Profilu tlačítkem „Smazat účet“.</p><button id="ok" class="primary">Rozumím</button>`);
  on('#ok', () => dialog.close());
}
function tab(t) {
  for (const p of ['collection', 'badges', 'profile', 'nearby']) $(p).hidden = p !== t;
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
}
function enter() {
  navigator.storage?.persist?.().catch(() => {}); // ať prohlížeč sbírku sám nesmaže
  $('auth').hidden = true; $('game').hidden = false;
  map = L.map('map', { minZoom: 2 }).setView([50.0755, 14.4378], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, tileSize: 512, zoomOffset: -1, attribution: '© OpenStreetMap' }).addTo(map);
  map.on('click', e => { if (manual) { const p = e.latlng.wrap(); setPos({ lat: p.lat, lng: p.lng }); $('gps').textContent = 'Poloha nastavená ručně. Klepnutím se posuneš.'; } });
  render(); startGps();
  setInterval(refreshOpen, 1000);
  setInterval(() => pos && setPos(pos), 60000); // střídání lidí, i když hráč stojí
  refreshPool().then(sync); setInterval(() => refreshPool().then(sync), 10 * 60000); addEventListener('online', sync);
  if (!state.avatar) toast('Tip: v Profilu si vytvoříš vlastní postavu.');
}
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => tab(b.dataset.tab));
document.querySelectorAll('[data-icon]').forEach(e => e.innerHTML = pixelIcon(e.dataset.icon));
$('center').onclick = () => map.setView([pos.lat, pos.lng], 17);
$('authForm').onsubmit = e => {
  e.preventDefault(); $('authError').textContent = '';
  try { state = store.enter($('name').value.trim()); } catch (x) { $('authError').textContent = x.message; return; }
  enter();
};
cloud.pool().then(() => { $('haveAccount').hidden = false; }).catch(() => {});
$('haveAccount').onclick = () => account('login');
if (store.players().length) $('players').innerHTML = `<h2>Pokračovat jako</h2>${playerList()}`;
$('players').querySelectorAll('[data-player]').forEach(b => b.onclick = () => { state = store.enter(b.dataset.player); enter(); });
$('hero').innerHTML = [0, 4, 37].map(i => avatar(CAST[i].answers)).join('');
state = store.state();
if (state) enter(); else $('auth').hidden = false;
