/* Envio de avisos do app Adventistas Mansour, no GitHub Actions (grátis em repositório público).
 *
 * Para que serve: mandar as notificações (FCM, do próprio Firebase) usando a chave secreta da conta de serviço,
 * que NUNCA pode ficar dentro do app. Esta chave fica só no "Secret" do GitHub (SERVICE_ACCOUNT_JSON).
 * O app (pelo plano gratuito, sem servidor) deixa "pedidos" no Firestore e este script, a cada ~5 minutos, faz o resto:
 *   1. Fila "outbox": avisos e eventos novos criados pelo ADM IAM / Comunicador. Envia a todos e grava no histórico.
 *   2. Lembretes de eventos (24 h e 1 h antes).
 *   3. Pedidos novos dos Desbravadores: avisa a liderança (sem o nome da criança no texto).
 *   4. Uma vez por dia: apaga dados antigos (pedidos, presenças, avisos, aparelhos sem uso).
 *
 * Variáveis (o workflow já passa estas):
 *   SERVICE_ACCOUNT_JSON   (SEGREDO) conteúdo do arquivo da conta de serviço do Firebase
 *   FIREBASE_PROJECT_ID    (opcional) o padrão é o project_id que está dentro do arquivo da chave
 *   TIMEZONE               (opcional) padrão America/Sao_Paulo
 *   REQUEST_RETENTION_DAYS (opcional) quanto tempo guardar pedidos dos Desbravadores. Padrão 365
 */
import { webcrypto as crypto } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const VERSION = '1.0.0';
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform';
const HOUR = 3600e3, DAY = 24 * HOUR;
const MAX_TOKENS = 2000;

/* ---------- Utilidades ---------- */
const enc = new TextEncoder();
const b64u = {
  from: buf => Buffer.from(buf).toString('base64url'),
  bytes: s => new Uint8Array(Buffer.from(s, 'base64url'))
};
class Fail extends Error { constructor(code, detail, fatal) { super(code); this.code = code; this.detail = detail || ''; this.fatal = !!fatal; } }
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const realSleep = ms => new Promise(r => setTimeout(r, ms));
const safeDecode = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };

/* ---------- Valores do Firestore (formato REST) ---------- */
const fsEnc = v => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(fsEnc) } };
  return { mapValue: { fields: fsFields(v) } };
};
const fsFields = o => { const f = {}; Object.keys(o).forEach(k => { if (o[k] !== undefined) f[k] = fsEnc(o[k]); }); return f; };
const fsDec = v => {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsDec);
  if ('mapValue' in v) return fsDecode(v.mapValue.fields || {});
  return null;
};
const fsDecode = f => { const o = {}; Object.keys(f || {}).forEach(k => { o[k] = fsDec(f[k]); }); return o; };
const docOut = d => ({ id: safeDecode(d.name.split('/').pop()), name: d.name, updateTime: d.updateTime, data: fsDecode(d.fields) });

/* ---------- Conta de serviço: token de acesso do Google ---------- */
const pemToDer = pem => b64u.bytes(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));

function readServiceAccount(env) {
  const raw = String(env.SERVICE_ACCOUNT_JSON || '').replace(/^﻿/, '').trim();
  if (!raw) throw new Fail('sem-conta-de-servico', 'O segredo SERVICE_ACCOUNT_JSON ainda não foi criado.', true);
  let sa; try { sa = JSON.parse(raw); } catch (e) { throw new Fail('conta-de-servico-invalida', 'O segredo SERVICE_ACCOUNT_JSON não é um JSON válido: cole o arquivo inteiro, de { até }.', true); }
  if (!sa.client_email || !sa.private_key) throw new Fail('conta-de-servico-invalida', 'Faltam client_email e private_key no segredo SERVICE_ACCOUNT_JSON.', true);
  return sa;
}

async function accessToken(cx) {
  if (cx.token && cx.token.exp - 120e3 > cx.now()) return cx.token.value;
  const sa = cx.sa, iat = Math.floor(cx.now() / 1000), aud = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const head = b64u.from(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claims = b64u.from(enc.encode(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud, iat, exp: iat + 3600 })));
  let sig;
  try {
    const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claims));
  } catch (e) { throw new Fail('conta-de-servico-invalida', 'A chave privada do segredo SERVICE_ACCOUNT_JSON não é válida.', true); }
  const res = await fetch(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + claims + '.' + b64u.from(sig) });
  if (!res.ok) throw new Fail('google-token-' + res.status, 'O Google recusou a chave. Gere uma chave nova (LEIA-ME, passo 8).', res.status === 400 || res.status === 401);
  const t = await res.json();
  cx.token = { value: t.access_token, exp: cx.now() + (t.expires_in || 3600) * 1000 };
  return cx.token.value;
}

/* ---------- Firestore (REST, com a conta de serviço: não passa pelas regras) ---------- */
const fsBase = cx => 'https://firestore.googleapis.com/v1/projects/' + cx.project + '/databases/(default)/documents';
async function fsCall(cx, path, init) {
  for (let attempt = 0; ; attempt++) {
    const tk = await accessToken(cx);
    const res = await fetch(fsBase(cx) + path, Object.assign({}, init, { headers: Object.assign({ Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, (init && init.headers) || {}) }));
    if ((res.status === 429 || res.status >= 500) && attempt < 2) { await cx.sleep(600 * (attempt + 1)); continue; }
    return res;
  }
}
async function fsFail(res, what) {
  let status = '', msg = ''; try { const j = await res.json(); const e = j.error || (Array.isArray(j) && j[0] && j[0].error) || {}; status = e.status || ''; msg = e.message || ''; } catch (e) { /* sem corpo */ }
  const err = new Fail('firestore-' + what + '-' + res.status, msg, res.status === 403 || res.status === 401);
  err.fsStatus = status;
  if (err.fatal) err.detail = 'O Firestore recusou o acesso (' + res.status + '). Confira se o banco foi criado e se a chave é deste projeto. ' + msg;
  return err;
}
async function getDoc(cx, path) {
  const res = await fsCall(cx, '/' + path);
  if (res.status === 404) return null;
  if (!res.ok) throw await fsFail(res, 'get');
  return docOut(await res.json());
}
/* Altera só os campos pedidos. Com "updateTime" a troca só vale se ninguém mexeu antes (é assim que "reservamos" um aviso). */
async function patchDoc(cx, path, fields, updateTime) {
  const q = Object.keys(fields).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&') + (updateTime ? '&currentDocument.updateTime=' + encodeURIComponent(updateTime) : '&currentDocument.exists=true');   // "exists" e "updateTime" são alternativas: a API recusa os dois juntos
  const res = await fsCall(cx, '/' + path + '?' + q, { method: 'PATCH', body: JSON.stringify({ fields: fsFields(fields) }) });
  if (res.ok) return true;
  const err = await fsFail(res, 'patch');
  if (updateTime && (err.fsStatus === 'FAILED_PRECONDITION' || err.fsStatus === 'ABORTED' || res.status === 409 || res.status === 412)) return false;
  throw err;
}
async function addDoc(cx, collection, data) {
  const res = await fsCall(cx, '/' + collection, { method: 'POST', body: JSON.stringify({ fields: fsFields(data) }) });
  if (!res.ok) throw await fsFail(res, 'add');
}
async function query(cx, collection, filters, limit, orderBy) {
  const sq = { from: [{ collectionId: collection }], limit: limit || 50 };
  if (filters.length) sq.where = filters.length === 1 ? { fieldFilter: filters[0] } : { compositeFilter: { op: 'AND', filters: filters.map(f => ({ fieldFilter: f })) } };
  if (orderBy) sq.orderBy = [{ field: { fieldPath: orderBy }, direction: 'ASCENDING' }];
  const res = await fsCall(cx, ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: sq }) });
  if (!res.ok) throw await fsFail(res, 'query');
  return (await res.json()).filter(r => r.document).map(r => docOut(r.document));
}
const flt = (field, op, value) => ({ field: { fieldPath: field }, op, value: fsEnc(value) });
async function deleteDocs(cx, docs) {
  for (let i = 0; i < docs.length; i += 400) {
    const res = await fsCall(cx, ':commit', { method: 'POST', body: JSON.stringify({ writes: docs.slice(i, i + 400).map(d => ({ delete: d.name })) }) });
    if (!res.ok) throw await fsFail(res, 'delete');
  }
}

/* ---------- Quem recebe ---------- */
async function allTokens(cx) {
  const docs = await query(cx, 'pushTokens', [], MAX_TOKENS);
  return docs.filter(d => typeof d.data.token === 'string' && d.data.token.length >= 50 && d.data.token.length <= 600);
}
async function dbvLeaderEmails(cx) {
  const [adms, leaders] = await Promise.all([query(cx, 'adms', [], 100), query(cx, 'leaders', [], 500)]);
  const set = new Set(adms.map(d => d.id.toLowerCase()));
  leaders.forEach(l => { if (l.data.active !== false && Array.isArray(l.data.roles) && l.data.roles.indexOf('lider_dbv') >= 0) set.add(l.id.toLowerCase()); });
  return set;
}
async function audience(cx, who) {
  const tokens = await allTokens(cx);
  if (who !== 'dbv') return tokens;
  const emails = await dbvLeaderEmails(cx);
  return tokens.filter(t => t.data.email && emails.has(String(t.data.email).toLowerCase()));   // o e-mail do aparelho é gravado pelas regras: só vale se for da própria pessoa
}

/* ---------- FCM: envio ---------- */
async function sendOne(cx, token, data, ttl) {
  const message = { token, data, webpush: { headers: { TTL: String(ttl || 86400), Urgency: 'high' } } };
  for (let attempt = 0; attempt < 3; attempt++) {
    const tk = await accessToken(cx);
    const res = await fetch('https://fcm.googleapis.com/v1/projects/' + cx.project + '/messages:send', { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
    if (res.ok) return 'ok';
    let e = {}; try { e = (await res.json()).error || {}; } catch (x) { /* sem corpo */ }
    const st = e.status || '', msg = e.message || '';
    if (res.status === 404 || st === 'NOT_FOUND' || st === 'UNREGISTERED') return 'dead';                                  // aparelho que desinstalou ou limpou o app
    if (res.status === 400 && /registration token|not a valid FCM/i.test(msg)) return 'dead';
    if (res.status === 401 || res.status === 403) throw new Fail('fcm-' + res.status, 'O Firebase recusou o envio (' + res.status + '). Confira se a "Firebase Cloud Messaging API" está ativada e se a chave é deste projeto. ' + msg, true);
    if (res.status === 429 || res.status >= 500) { await cx.sleep(700 * (attempt + 1)); continue; }
    return 'failed';
  }
  return 'failed';
}

async function sendTo(cx, tokens, d) {
  const data = { title: clean(d.title, 120), body: clean(d.body, 240), url: d.url || './', tag: d.tag || d.kind || 'aviso', kind: d.kind || 'aviso' };
  const out = { tokens: tokens.length, sent: 0, failed: 0, removed: 0 };
  let i = 0, stop = null;
  const lane = async () => {
    while (i < tokens.length && !stop) {
      const t = tokens[i++];
      try {
        const r = await sendOne(cx, t.data.token, data, d.ttl);
        if (r === 'ok') out.sent++;
        else if (r === 'dead') { out.removed++; await deleteDocs(cx, [t]).catch(() => { /* limpeza tenta de novo no dia seguinte */ }); }
        else out.failed++;
      } catch (e) { stop = e; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(8, tokens.length) }, lane));
  if (stop) throw stop;
  if (tokens.length && !out.sent && out.failed) throw new Fail('fcm-todos-falharam', 'Nenhum aparelho recebeu. Tentamos de novo no próximo ciclo.');
  return out;
}

/* ---------- Tarefas ---------- */
function whenText(ms, cx) {
  const tz = cx.tz;
  const day = d => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const time = new Intl.DateTimeFormat('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(ms).replace(':', 'h');
  const dayText = day(ms) === day(cx.now()) ? 'hoje' : (day(ms) === day(cx.now() + DAY) ? 'amanhã' : new Intl.DateTimeFormat('pt-BR', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(ms));
  return dayText + ' às ' + time;
}

/* 1. Fila de avisos criada pelo app (só ADM IAM e Comunicador conseguem gravar aqui, pelas regras) */
async function outbox(cx) {
  const list = await query(cx, 'outbox', [], 5, 'created');   // poucos por ciclo: é também o limite contra excesso de avisos
  for (const o of list) {
    const d = o.data;
    if (d.claimed) continue;                                  // já reservado (outro ciclo ou falha no meio): nunca repete, para ninguém receber duas vezes
    if ((d.tries || 0) >= 3) { await deleteDocs(cx, [o]); cx.log('aviso descartado depois de 3 tentativas ' + o.id); continue; }
    if (!(await patchDoc(cx, 'outbox/' + o.id, { claimed: cx.now() }, o.updateTime))) continue;
    try {
      const kind = d.kind === 'evento' ? 'evento' : 'aviso', title = clean(d.title, 120), body = clean(d.body, 200), by = String(d.by || '').toLowerCase();
      let ev = null;
      if (title.length < 2) { await deleteDocs(cx, [o]); continue; }
      if (d.eventId) {
        if (!/^[A-Za-z0-9]{10,40}$/.test(String(d.eventId))) { await deleteDocs(cx, [o]); continue; }
        ev = await getDoc(cx, 'events/' + d.eventId);
        const own = ev && ev.data.by === by, adm = !own && ev ? !!(await getDoc(cx, 'adms/' + encodeURIComponent(by))) : false;
        if (!ev || !(own || adm)) { await deleteDocs(cx, [o]); cx.log('aviso de evento descartado (evento apagado ou de outra pessoa) ' + o.id); continue; }
      }
      const tag = kind === 'evento' && d.eventId ? 'evento-' + d.eventId : 'aviso-' + o.id;
      const r = await sendTo(cx, await audience(cx, 'all'), { title, body, url: kind === 'evento' ? './#eventos' : './#inicio', kind, tag });
      await addDoc(cx, 'notices', Object.assign({ kind, title, body, ts: new Date(cx.now()) }, d.eventId ? { eventId: String(d.eventId) } : {}));
      if (ev && Number.isFinite(ev.data.startMs)) {            // já avisamos agora: se o evento é logo, não repete o lembrete em seguida
        const left = ev.data.startMs - cx.now(), flags = {};
        if (left <= DAY) flags.rem24For = ev.data.startMs;
        if (left <= HOUR) flags.rem1For = ev.data.startMs;
        if (Object.keys(flags).length) await patchDoc(cx, 'events/' + d.eventId, flags).catch(() => {});
      }
      await deleteDocs(cx, [o]);
      cx.log('aviso enviado (' + kind + ') a ' + r.sent + ' aparelhos' + (r.removed ? ', ' + r.removed + ' removidos' : ''));
    } catch (e) {
      await patchDoc(cx, 'outbox/' + o.id, { claimed: null, tries: (d.tries || 0) + 1 }).catch(() => {});   // libera para tentar de novo
      throw e;
    }
  }
}

/* 2. Lembretes: 24 h e 1 h antes */
async function reminders(cx) {
  const now = cx.now();
  const list = await query(cx, 'events', [flt('startMs', 'GREATER_THAN_OR_EQUAL', now), flt('startMs', 'LESS_THAN_OR_EQUAL', now + DAY)], 10, 'startMs');
  let tokens = null;
  for (const e of list) {
    const ms = e.data.startMs, left = ms - now, title = clean(e.data.title, 80), place = clean(e.data.place, 60);
    if (!(ms > now)) continue;
    const near = left <= HOUR && e.data.rem1For !== ms, far = left > HOUR && e.data.rem24For !== ms;
    if (!near && !far) continue;
    if (!(await patchDoc(cx, 'events/' + e.id, near ? { rem1For: ms, rem24For: ms } : { rem24For: ms }, e.updateTime))) continue;
    tokens = tokens || await audience(cx, 'all');
    try {
      if (near) {
        const mins = Math.max(1, Math.round(left / 60e3));
        await sendTo(cx, tokens, { title: 'Começa ' + (mins >= 50 ? 'em 1 hora' : 'em ' + mins + ' minutos') + ': ' + title, body: place, url: './#eventos', kind: 'lembrete', tag: 'lembrete-' + e.id, ttl: 3600 });
      } else {
        await sendTo(cx, tokens, { title: 'Lembrete: ' + title, body: 'Começa ' + whenText(ms, cx) + (place ? ' · ' + place : ''), url: './#eventos', kind: 'lembrete', tag: 'lembrete-' + e.id, ttl: 6 * HOUR });
      }
      cx.log('lembrete ' + (near ? '1h ' : '24h ') + e.id);
    } catch (err) {
      await patchDoc(cx, 'events/' + e.id, near ? { rem1For: null } : { rem24For: null }).catch(() => {});   // não deu certo: tenta de novo no próximo ciclo
      throw err;
    }
  }
}

/* 3. Pedidos novos dos Desbravadores */
const DBV_PUSH = { title: 'Novo pedido nos Desbravadores', body: 'Alguém quer participar do clube. Abra o painel para ver.', url: './#painel', kind: 'dbv', tag: 'dbv-pedido' };
async function dbvSweep(cx) {
  const list = await query(cx, 'requests', [flt('created', 'GREATER_THAN_OR_EQUAL', new Date(cx.now() - 12 * HOUR))], 20, 'created');
  const fresh = list.filter(x => x.data.notified !== true).slice(0, 10);
  if (!fresh.length) return;
  const targets = await audience(cx, 'dbv');
  if (!targets.length) { cx.log('pedidos novos, mas nenhum aparelho de líder está registrado ainda'); return; }
  const claimed = [];
  for (const r of fresh) if (await patchDoc(cx, 'requests/' + r.id, { notified: true }, r.updateTime)) claimed.push(r);
  if (!claimed.length) return;
  try { await sendTo(cx, targets, DBV_PUSH); }
  catch (e) { for (const r of claimed) await patchDoc(cx, 'requests/' + r.id, { notified: false }).catch(() => {}); throw e; }
  cx.log('pedidos avisados ' + claimed.length);
}

/* 4. Limpeza diária (03h no horário de Brasília) */
async function cleanup(cx) {
  const days = Math.max(30, Number(cx.env.REQUEST_RETENTION_DAYS) || 365), now = cx.now();
  const jobs = [['requests', 'created', days * DAY], ['rsvps', 'ts', 365 * DAY], ['notices', 'ts', 90 * DAY], ['pushTokens', 'ts', 120 * DAY], ['outbox', 'created', 2 * DAY]];
  for (const j of jobs) {
    const old = await query(cx, j[0], [flt(j[1], 'LESS_THAN', new Date(now - j[2]))], 100);
    if (old.length) { await deleteDocs(cx, old); cx.log('apagados ' + old.length + ' de ' + j[0]); }
  }
}

/* ---------- Execução ---------- */
export async function run(env, opts) {
  opts = opts || {};
  const result = { log: [], errors: [], fatal: null };
  const cx = { env, now: opts.now || Date.now, sleep: opts.sleep || realSleep, tz: env.TIMEZONE || 'America/Sao_Paulo', log: m => result.log.push(m), token: null };
  try {
    cx.sa = readServiceAccount(env);
    cx.project = env.FIREBASE_PROJECT_ID || cx.sa.project_id;
    if (!cx.project) throw new Fail('sem-projeto', 'Não achei o id do projeto Firebase.', true);
  } catch (e) { result.fatal = e.detail || e.code; return result; }
  const at = new Date(cx.now());
  const steps = [['avisos', outbox], ['lembretes', reminders], ['pedidos', dbvSweep]];
  if (opts.cleanup || (at.getUTCHours() === 6 && at.getUTCMinutes() < 30)) steps.push(['limpeza', cleanup]);
  for (const s of steps) {
    try { await s[1](cx); }
    catch (e) {
      if (e && e.fatal) { result.fatal = (e.detail || e.code); return result; }
      result.errors.push('erro em ' + s[0] + ': ' + ((e && e.code) || (e && e.message)) + (e && e.detail ? ' (' + clean(e.detail, 200) + ')' : ''));
    }
  }
  return result;
}

async function main() {
  if (!String(process.env.SERVICE_ACCOUNT_JSON || '').trim()) {
    console.log('::warning title=Avisos desligados::O segredo SERVICE_ACCOUNT_JSON ainda não foi criado (LEIA-ME, passo 8). Nada foi enviado.');
    return;
  }
  const r = await run(process.env);
  r.log.forEach(l => console.log(l));
  r.errors.forEach(e => console.log('::warning title=Aviso não enviado::' + e));
  if (!r.log.length && !r.errors.length && !r.fatal) console.log('nada para enviar agora');
  if (r.fatal) { console.log('::error title=Avisos parados::' + r.fatal); process.exitCode = 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
