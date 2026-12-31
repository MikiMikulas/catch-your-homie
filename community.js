// Postavy od hráčů: jméno i lore se skládají z připravených dílů, v databázi jsou jen jejich čísla.
// Nové věty přidávej jen na konec seznamů, jinak se změní už vytvořené postavy.
import { GIFTS, validAnswers } from './game.js?v=7';
export const FIRST = ['Bohouš', 'Květa', 'Arnošt', 'Zdena', 'Ctibor', 'Růžena', 'Oskar', 'Libuše', 'Mojmír', 'Drahomíra', 'Kvido', 'Blanka', 'Servác', 'Ludmila', 'Hubert', 'Vlasta', 'Metoděj', 'Jiřina', 'Alfons', 'Otylie', 'Radovan', 'Zora', 'Hynek', 'Bedřiška'];
export const NICK = ['z Konečné', 'od Vedle', 'Skoro Slavně', 'Nula Bodů', 'Bez Návodu', 'Na Druhý Pokus', 'Plán B', 'z Mezipatra', 'Málem', 'Zítra Určitě', 'Čtvrté Místo', 'Těsně Vedle', 'Obráceně', 'Na Půl Plynu', 'Pozdní Příchod', 'Bez Záruky'];
// [věta o velkém snu, krátká odpověď do kvízu]
export const DREAM = [
  ['otevřít zoo pro neviditelná zvířata', 'Zoo pro neviditelná zvířata'], ['přeplavat Vltavu po délce', 'Přeplavat Vltavu po délce'], ['vynalézt tišší ticho', 'Vynalézt tišší ticho'], ['vyhrát mistrovství světa ve schovávané', 'Vyhrát ve schovávané'],
  ['postavit nejvyšší sklep v Evropě', 'Postavit nejvyšší sklep'], ['založit kapelu, kde všichni hrají na triangl', 'Kapela samých trianglů'], ['napsat kuchařku bez jídla', 'Kuchařka bez jídla'], ['vycvičit hlemýždě na dostihy', 'Hlemýždí dostihy'],
  ['otevřít obchod s použitými bublinami', 'Obchod s bublinami'], ['natočit film pozpátku od konce ke konci', 'Film pozpátku'], ['doletět na Měsíc na koštěti', 'Na Měsíc na koštěti'], ['zavést osmý den v týdnu', 'Osmý den v týdnu'],
  ['prodávat lední medvědy jako klimatizaci', 'Medvědi jako klimatizace'], ['obkreslit celou republiku tužkou', 'Obkreslit republiku'], ['naučit semafory čtvrtou barvu', 'Čtvrtá barva semaforu'], ['zapsat se do dějin, ale nenápadně', 'Nenápadně do dějin']
];
export const FLOP = ['přišel jeden člověk a hledal záchod', 'skončilo to o tři minuty dřív, než to začalo', 'úřad to povolil jen v přestupném roce', 'všechno vyšlo, jen v sousedním městě', 'návod byl vzhůru nohama', 'zbyla z toho jedna velmi hezká fotka krabice', 'porota omylem ocenila stojan', 'odnesl to vítr, a to doslova', 'noviny o tom napsaly pod počasí', 'nikdo si nevšiml, ani po letech', 'došly baterky, i když to na baterky nebylo', 'vyhrál to kolemjdoucí pes', 'zahájení se překrylo s ukončením', 'předběhla to holubí konkurence'];
export const QUIRK = ['zdraví výtahy jménem', 'sbírá prošlé kupony', 'nosí v kapse náhradní kapsu', 'počítá schody nahlas', 'věří, že eskalátory spí', 'píše dopisy parkovacím automatům', 'má oblíbenou dlaždici', 'nikdy nepřijde na čas, zato vždy s koláčem', 'umí předpovědět včerejší počasí', 'tleská tramvajím, když přijedou', 'zná všechny holuby osobně', 'mluví s navigací a hádá se s ní', 'každé úterý slaví Silvestra', 'má vizitky, na kterých nic není'];
const ITEMS = Object.keys(GIFTS);
export const QUESTS = ['Kvíz', 'Postřeh', 'Dárek'];
const STEPS = ['kviz', 'tap', 'fetch'], XP = { 'běžný': 10, 'vzácný': 25, 'epický': 60, 'legendární': 150 };
export const FIELDS = { first: FIRST, nick: NICK, dream: DREAM, flop: FLOP, quirk: QUIRK, quest: QUESTS };
export const loreOf = r => `Velký sen: ${DREAM[r.dream][0]}. Jak to dopadlo: ${FLOP[r.flop]}. A ještě něco: ${QUIRK[r.quirk]}.`;
export const nameOf = r => `${FIRST[r.first]} ${NICK[r.nick]}`;
export const validText = r => Object.entries(FIELDS).every(([k, l]) => Number.isInteger(r[k]) && r[k] >= 0 && r[k] < l.length);
// Řádek z databáze → postava pro hru. Cokoliv neplatného se zahodí.
export function toPerson(r) {
  if (!r || typeof r.id !== 'string' || !/^[0-9a-f-]{36}$/.test(r.id) || !Object.hasOwn(XP, r.rarity) || !validText(r) || !validAnswers(r.look)) return null;
  const n = DREAM.length;
  return { pid: 'u:' + r.id, name: nameOf(r), rarity: r.rarity, xp: XP[r.rarity], lore: loreOf(r), answers: r.look, community: true, talk: null,
    quiz: { q: `Jaký velký sen má ${nameOf(r)}?`, options: [DREAM[r.dream][1], DREAM[(r.dream + 5) % n][1], DREAM[(r.dream + 11) % n][1]] },
    tap: 'Chyť příležitost ve správnou chvíli', fetch: ITEMS[(r.dream + r.quirk) % ITEMS.length], steps: r.rarity === 'legendární' ? STEPS : [STEPS[r.quest]] };
}
