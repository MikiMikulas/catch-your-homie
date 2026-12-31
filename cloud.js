// Supabase přes REST. Publishable klíč je určený do prohlížeče, data chrání pravidla v supabase/schema.sql.
const URL_ = 'https://zdkhbdeouaambgzyjugm.supabase.co', KEY = 'sb_publishable_i_y4LF_SsB3NtCHn7R9t-w_oMry6srh', SESSION = 'catch-your-homie:session';
const COLS = 'id,look,first,nick,dream,flop,quirk,quest,rarity';
const read = () => { try { return JSON.parse(localStorage.getItem(SESSION)); } catch { return null; } };
const write = s => s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION);
const MSG = { invalid_credentials: 'Špatný e-mail nebo heslo.', user_already_exists: 'Tenhle e-mail už účet má. Přihlas se.', email_exists: 'Tenhle e-mail už účet má. Přihlas se.', weak_password: 'Heslo je moc slabé, zkus delší.', email_address_invalid: 'Tenhle e-mail nejde použít.', email_not_confirmed: 'Nejdřív potvrď e-mail.', over_email_send_rate_limit: 'Moc registrací najednou, zkus to za hodinu.', over_request_rate_limit: 'Moc pokusů, zkus to za chvíli.', signup_disabled: 'Registrace je vypnutá.', PGRST205: 'Databáze ještě není připravená.', PGRST202: 'Databáze ještě není připravená.' };
async function call(path, { method = 'GET', body, token, prefer } = {}) {
  let r;
  try { r = await fetch(URL_ + path, { method, signal: AbortSignal.timeout(12000), headers: { apikey: KEY, ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }), ...(prefer && { Prefer: prefer }) }, body: body && JSON.stringify(body) }); }
  catch { throw new Error('Nepodařilo se spojit se serverem.'); }
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch {}
  if (r.ok) return data;
  const e = new Error(data?.message === 'limit_characters' ? 'Víc než 10 postav vytvořit nejde.' : MSG[data?.error_code || data?.code] || 'Server požadavek odmítl.'); e.status = r.status; throw e;
}
const keep = d => { const s = { access: d.access_token, refresh: d.refresh_token, until: Date.now() + d.expires_in * 1000, uid: d.user.id, email: d.user.email }; write(s); return s; };
export const session = read;
let renewing;
async function token() {
  const s = read(); if (!s) throw new Error('Nejdřív se přihlas.');
  if (s.until > Date.now() + 60000) return s.access;
  renewing ||= call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } }).then(keep)
    .catch(e => { if (e.status >= 400 && e.status < 500 && e.status !== 429) { write(null); throw new Error('Přihlášení vypršelo, přihlas se znovu.'); } throw e; }).finally(() => renewing = null);
  return (await renewing).access;
}
const authed = async (path, o = {}) => call(path, { ...o, token: await token() });
export async function signUp(email, password) {
  const d = await call('/auth/v1/signup', { method: 'POST', body: { email, password } });
  if (!d.access_token) throw new Error('Účet čeká na potvrzení. Klikni na odkaz v e-mailu a pak se přihlas.');
  return keep(d);
}
export const signIn = async (email, password) => keep(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }));
export async function signOut() { const s = read(); write(null); if (s) await call('/auth/v1/logout?scope=local', { method: 'POST', token: s.access }).catch(() => {}); }
export async function deleteAccount() { await authed('/rest/v1/rpc/delete_me', { method: 'POST', body: {} }); write(null); }

export const pool = () => call(`/rest/v1/characters?select=${COLS}&order=created_at.desc&limit=500`);
const byIds = ids => ids.length ? call(`/rest/v1/characters?select=${COLS}&id=in.(${ids.join(',')})`) : [];
export async function rows(ids) { const out = []; for (let i = 0; i < ids.length; i += 80) out.push(...await byIds(ids.slice(i, i + 80))); return out; }
export const mine = () => authed('/rest/v1/rpc/my_characters', { method: 'POST', body: {} });
export const publish = c => authed(`/rest/v1/characters?select=${COLS}`, { method: 'POST', body: c, prefer: 'return=representation' }).then(r => r[0]);
export const getProfile = async () => (await authed('/rest/v1/profiles?select=name,avatar'))[0] || null;
export const saveProfile = async p => { const old = await getProfile(); return authed(old ? `/rest/v1/profiles?id=eq.${read().uid}` : '/rest/v1/profiles', { method: old ? 'PATCH' : 'POST', body: p, prefer: 'return=minimal' }); };
export async function getCatches() { const out = []; for (;;) { const r = await authed(`/rest/v1/catches?select=id,pid,quests,caught_at&order=caught_at,id&limit=1000&offset=${out.length}`); out.push(...r); if (r.length < 1000) return out; } }
export const addCatches = list => authed('/rest/v1/catches?on_conflict=id', { method: 'POST', body: list, prefer: 'return=minimal,resolution=ignore-duplicates' });
export const removeCatch = id => authed(`/rest/v1/catches?id=eq.${id}`, { method: 'DELETE' });
