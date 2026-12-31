import { avatar, pixelIcon } from './avatar.js?v=4';
import { PARTS, NAME_MAX, LORE_MAX, CATCH_RADIUS as radius, randomAnswers, randomName, randomLore } from './game.js?v=4';
import * as store from './store.js?v=4';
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
const dist = c => pos && !c.caught ? map.distance([pos.lat, pos.lng], [c.lat, c.lng]) : Infinity;

function render() {
  $('who').textContent = state.user; $('level').textContent = `Úroveň ${state.level} · ${state.xp} XP`;
  const lo = 25 * (state.level - 1) ** 2, hi = 25 * state.level ** 2;
  $('xp').style.width = `${(state.xp - lo) / (hi - lo) * 100}%`;
  $('collection').innerHTML = `<h2>Sbírka (${state.caught.length})</h2>` + (state.caught.length ? `<div class="grid">${state.caught.map(c => `<button class="card" data-id="${c.id}">${avatar(c.answers)}<b>${esc(c.name)}</b><span class="rar" data-r="${c.rarity}">${c.rarity}</span></button>`).join('')}</div>` : '<p>Zatím prázdno. Vymysli si postavu a dojdi si pro ni.</p>');
  $('collection').querySelectorAll('[data-id]').forEach(b => b.onclick = () => detail(state.caught.find(c => c.id == b.dataset.id)));
  $('badges').innerHTML = `<h2>Odznaky (${state.badges.filter(b => b.earned).length}/${state.badges.length})</h2><div class="grid">${state.badges.map(b => `<div class="badge ${b.earned ? '' : 'locked'}"><i>${pixelIcon(b.icon)}</i><b>${b.name}</b><small>${b.earned ? 'Získáno' : b.desc}</small></div>`).join('')}</div>`;
  profile();
  pins();
}
const RARITY = ['běžný', 'vzácný', 'epický', 'legendární'];
const playerList = () => store.players().map(p => `<button type="button" class="player" data-player="${esc(p.name)}"><b>${esc(p.name)}</b><span>Úroveň ${p.level} · ${p.caught} chyceno</span></button>`).join('');
function profile() {
  const { caught, wild, badges } = state, best = [...caught].sort((a, b) => b.xp - a.xp)[0];
  const next = 25 * state.level ** 2 - state.xp, species = PARTS.find(p => p.id === 'species').o;
  const stats = [[state.level, 'Úroveň'], [state.xp, 'XP celkem'], [caught.length, 'Chyceno'], [wild.length, 'Na útěku'], [`${badges.filter(b => b.earned).length}/${badges.length}`, 'Odznaky'], [`${new Set(caught.map(c => c.answers.species)).size}/${Object.keys(species).length}`, 'Druhy']];
  const others = store.players().length > 1;
  $('profile').innerHTML = `<h2>${esc(state.user)}</h2><p>${state.created ? `Hraje od ${new Date(state.created).toLocaleDateString('cs-CZ')}. ` : ''}Do další úrovně chybí ${next} XP.</p>
    <div class="stats">${stats.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    <h3>Úlovky podle vzácnosti</h3><div class="rarities">${RARITY.map(r => `<span class="rar" data-r="${r}">${r}: ${caught.filter(c => c.rarity === r).length}</span>`).join('')}</div>
    <h3>Nejcennější úlovek</h3>${best ? `<button class="player" id="best">${avatar(best.answers)}<b>${esc(best.name)}</b><span class="rar" data-r="${best.rarity}">${best.rarity}</span></button>` : '<p>Zatím žádný. Vymysli si postavu a dojdi si pro ni.</p>'}
    <h3>Hráči v tomhle zařízení</h3><div class="players">${playerList()}</div>${others ? '<small>Klepnutím hráče přepneš.</small>' : ''}
    <div class="account"><button id="logout">Nový hráč</button><button id="wipe" class="danger">Smazat hráče</button></div>
    <small>Hráč i sbírka se ukládají jen v tomhle zařízení.</small>`;
  if (best) $('best').onclick = () => detail(best);
  $('profile').querySelectorAll('[data-player]').forEach(b => {
    if (b.dataset.player === state.user) { b.classList.add('on'); b.setAttribute('aria-current', 'true'); }
    b.onclick = act(() => { if (b.dataset.player !== state.user) { store.enter(b.dataset.player); location.reload(); } });
  });
  $('logout').onclick = act(() => { store.leave(); location.reload(); });
  $('wipe').onclick = () => {
    show('<h2>Smazat hráče?</h2><p>Zmizí i všechny postavy a odznaky. Nejde to vrátit.</p><div class="row"><button id="no">Nechat</button><button id="yes" class="danger">Smazat</button></div>');
    on('#no', () => dialog.close()); on('#yes', act(async () => { store.wipe(); location.reload(); }));
  };
}
function pins() {
  markers.forEach(m => m.remove());
  // Nejdřív postavy na útěku, za nimi úlovky (starší úlovky místo uložené nemají).
  markers = [...state.wild, ...state.caught.filter(c => Number.isFinite(c.lat))].map(c => {
    const size = c.caught ? 40 : 54;
    return L.marker([c.lat, c.lng], { title: c.name, alt: c.name, zIndexOffset: c.caught ? -1000 : 0, icon: L.divIcon({ className: `pin${c.caught ? ' caught' : dist(c) <= radius ? ' near' : ''}`, html: avatar(c.answers), iconSize: [size, size] }) }).addTo(map).on('click', () => detail(c));
  });
}
function setPos(p) {
  const first = !pos; pos = p;
  if (!me) me = L.marker([p.lat, p.lng], { interactive: false, alt: 'Ty', icon: L.divIcon({ className: 'me', iconSize: [20, 20] }) }).addTo(map);
  me.setLatLng([p.lat, p.lng]);
  if (first) map.setView([p.lat, p.lng], 17);
  state.wild.forEach((c, i) => markers[i]?.getElement()?.classList.toggle('near', dist(c) <= radius));
  $('center').hidden = false;
  // Otevřená karta se při chůzi průběžně aktualizuje.
  if (openWild && dialog.open) {
    dialog.querySelector('#dist').textContent = distText(openWild);
    const b = dialog.querySelector('#catch'); if (!b.dataset.busy) b.disabled = dist(openWild) > radius;
  }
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
const distText = c => { const d = dist(c); return d <= radius ? 'Jsi dost blízko!' : pos ? `Vzdálenost ${Math.round(d)} m, chytit jde do ${radius} m.` : 'Nejdřív potřebuju tvou polohu.'; };
function detail(c, fresh = false) {
  const d = dist(c);
  show(`${avatar(c.answers)}<div>${fresh ? '<b>Právě ti utekl!</b>' : ''}<h2>${esc(c.name)}</h2><span class="rar" data-r="${c.rarity}">${c.rarity} · ${c.xp} XP</span></div><p><b>Schopnost:</b> ${esc(c.power)}</p><p>${esc(c.lore)}</p>${c.caught ? '' : `<p><b id="dist">${distText(c)}</b></p>`}${Number.isFinite(c.lat) ? '<button id="where">Ukázat na mapě</button>' : ''}<div class="row"><button id="close">Zavřít</button><button id="drop" class="danger">Pustit</button>${c.caught ? '' : `<button id="catch" class="primary" ${d <= radius ? '' : 'disabled'}>Chytit!</button>`}</div>`);
  if (!c.caught) openWild = c;
  on('#where', () => { dialog.close(); tab('map'); map.setView([c.lat, c.lng], 18); });
  on('#close', () => dialog.close());
  on('#drop', () => {
    show(`<h2>Pustit postavu?</h2><p>${esc(c.name)} zmizí navždy.</p><div class="row"><button id="no">Nechat</button><button id="yes" class="danger">Pustit</button></div>`);
    on('#no', () => detail(c)); on('#yes', act(async () => { state = store.drop(c.id); dialog.close(); render(); }));
  });
  on('#catch', act(async e => {
    e.currentTarget.dataset.busy = '1';
    const r = store.capture(c.id, pos); state = r.state; render();
    show(`${avatar(c.answers)}<h2>Chyceno! +${c.xp} XP</h2><p>${esc(c.name)} je ve tvé sbírce.</p>${r.newBadges.map(b => `<div class="badge"><i>${pixelIcon(b.icon)}</i><b>Nový odznak: ${b.name}</b></div>`).join('')}<button id="ok" class="primary">Paráda</button>`);
    on('#ok', () => dialog.close());
  }));
}
function create() {
  if (!pos) return toast('Nejdřív potřebuju tvou polohu. Povol GPS nebo klepni do mapy.');
  let a = randomAnswers(), part = PARTS[0];
  const text = { name: randomName(), lore: '', ownLore: false };
  const library = () => {
    show(`<div id="preview"></div><div class="tabs" role="tablist">${PARTS.map(p => `<button role="tab" data-part="${p.id}">${p.name}</button>`).join('')}</div><div class="parts"></div><div class="row"><button id="cancel">Zrušit</button><button id="random">Náhodně</button><button id="next" class="primary">Dál</button></div>`);
    dialog.scrollTop = 0;
    const draw = () => {
      dialog.querySelector('#preview').innerHTML = avatar(a);
      dialog.querySelectorAll('[data-part]').forEach(b => { b.setAttribute('aria-selected', b.dataset.part === part.id); b.classList.toggle('on', b.dataset.part === part.id); });
      const box = dialog.querySelector('.parts'), y = box.scrollTop;
      box.innerHTML = Object.entries(part.o).map(([k, v]) => `<button data-k="${k}" aria-pressed="${a[part.id] === k}" class="${a[part.id] === k ? 'on' : ''}">${avatar({ ...a, [part.id]: k })}${v}</button>`).join('');
      box.scrollTop = y;
      box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { a = { ...a, [part.id]: b.dataset.k }; draw(); box.querySelector('.on')?.focus({ preventScroll: true }); });
    };
    dialog.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { part = PARTS.find(p => p.id === b.dataset.part); dialog.querySelector('.parts').scrollTop = 0; draw(); b.scrollIntoView({ inline: 'center', block: 'nearest' }); });
    on('#cancel', () => dialog.close()); on('#random', () => { a = randomAnswers(); draw(); }); on('#next', story);
    draw();
  };
  const story = () => {
    if (!text.ownLore) text.lore = randomLore(a);
    show(`<div id="preview">${avatar(a)}</div><label>Jméno<input id="cName" maxlength="${NAME_MAX}" autocomplete="off"></label><label>Lore<textarea id="cLore" rows="6" maxlength="${LORE_MAX}" placeholder="Odkud se vzal? Co umí? Čeho se bojí?"></textarea></label><small><span id="count"></span> · Přepiš si ho, jak chceš. Jen si vymýšlej, o skutečných lidech nepiš.</small><div class="row"><button id="back">Zpět</button><button id="dice">Vylosovat</button><button id="go" class="primary">Vypustit!</button></div>`);
    dialog.scrollTop = 0;
    const name = dialog.querySelector('#cName'), lore = dialog.querySelector('#cLore');
    const fill = () => { name.value = text.name; lore.value = text.lore; count(); };
    const count = () => dialog.querySelector('#count').textContent = `${lore.value.length}/${LORE_MAX}`;
    name.oninput = () => text.name = name.value;
    lore.oninput = () => { text.lore = lore.value; text.ownLore = !!lore.value.trim(); count(); };
    fill();
    on('#back', library);
    on('#dice', () => { Object.assign(text, { name: randomName(), lore: randomLore(a), ownLore: false }); fill(); });
    on('#go', act(() => {
      const r = store.create(pos, a, text);
      state = r.state; tab('map'); render();
      const c = state.wild.find(x => x.id === r.id);
      map.fitBounds([[pos.lat, pos.lng], [c.lat, c.lng]], { padding: [70, 70], maxZoom: 17 });
      detail(c, true);
    }));
  };
  library();
}
function tab(t) {
  for (const p of ['collection', 'badges', 'profile']) $(p).hidden = p !== t;
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
}
function enter() {
  navigator.storage?.persist?.().catch(() => {}); // ať prohlížeč sbírku sám nesmaže
  $('auth').hidden = true; $('game').hidden = false;
  map = L.map('map', { minZoom: 2 }).setView([50.0755, 14.4378], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, tileSize: 512, zoomOffset: -1, attribution: '© OpenStreetMap' }).addTo(map);
  map.on('click', e => { if (manual) { const p = e.latlng.wrap(); setPos({ lat: p.lat, lng: p.lng }); $('gps').textContent = 'Poloha nastavená ručně. Klepnutím se posuneš.'; } });
  render(); startGps();
}
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => tab(b.dataset.tab));
document.querySelectorAll('[data-icon]').forEach(e => e.innerHTML = pixelIcon(e.dataset.icon));
$('center').onclick = () => map.setView([pos.lat, pos.lng], 17);
$('create').onclick = create;
$('authForm').onsubmit = e => {
  e.preventDefault(); $('authError').textContent = '';
  try { state = store.enter($('name').value.trim()); } catch (x) { $('authError').textContent = x.message; return; }
  enter();
};
if (store.players().length) $('players').innerHTML = `<h2>Pokračovat jako</h2>${playerList()}`;
$('players').querySelectorAll('[data-player]').forEach(b => b.onclick = () => { state = store.enter(b.dataset.player); enter(); });
$('hero').innerHTML = [
  { species: 'kocour', hat: 'cylindr', outfit: 'oblek', color: 'modra', item: 'ryba', mood: 'drsne' },
  { species: 'houba', hat: 'nic', outfit: 'svetr', color: 'zelena', item: 'kafe', mood: 'vesele' },
  { species: 'robot', hat: 'koruna', outfit: 'plast', color: 'fialova', item: 'rohlik', mood: 'vydesene' }
].map(avatar).join('');
state = store.state();
if (state) enter(); else $('auth').hidden = false;
