/* Dados do app: Firebase (Authentication + Firestore em tempo real).
   A API é a mesma do protótipo (leituras simples em IASD.store.state, escritas viram gravações no Firestore). */
(function () {
  'use strict';
  const U = IASD.U;
  const FB = self.IASD_FIREBASE || {};
  const KEY = 'iasd-mansour-v1';
  const listeners = [];
  const configured = !!(FB.apiKey && FB.projectId && FB.appId && FB.messagingSenderId);

  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { prefs = {}; }
  if (!prefs.lastRead) prefs.lastRead = new Date().toISOString();
  const savePrefs = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* armazenamento bloqueado */ } };
  savePrefs();

  const st = {
    configured, ready: false, uid: null, mode: prefs.mode || null, session: null,
    events: [], schedule: [], scheduleSample: false, requests: [], leaders: [], adms: [], club: {}, rsvps: [], notifs: [],
    rawNotifs: [], device: {}
  };
  const S = IASD.store = { state: st };

  /* Aviso para a tela: junta várias mudanças seguidas em uma só atualização. */
  let pending = false;
  function emit() {
    if (pending) return; pending = true;
    setTimeout(() => { pending = false; listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }, 30);
  }
  S.on = f => listeners.push(f);
  S.emit = emit;
  S.setDevice = () => {};
  S.reset = () => {};

  S.isLeader = () => false; S.role = () => null; S.unread = () => 0; S.myNotifs = () => []; S.upcoming = () => []; S.sortedEvents = () => [];
  S.takeLoginError = () => null;
  if (!configured) { st.ready = true; return; }

  firebase.initializeApp(FB);
  const auth = firebase.auth(), db = firebase.firestore(), TS = firebase.firestore.FieldValue.serverTimestamp;
  S.auth = auth; S.db = db;
  try { db.settings({ ignoreUndefinedProperties: true, experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { /* já configurado */ }
  try { db.enablePersistence({ synchronizeTabs: true }).catch(() => { /* sem cache offline neste navegador */ }); } catch (e) { /* idem */ }

  const iso = ts => (ts && ts.toDate ? ts.toDate().toISOString() : (typeof ts === 'string' ? ts : ''));
  const friendly = e => {
    const c = e && e.code;
    if (c === 'permission-denied') return 'Sem permissão para isso. Entre de novo como líder.';
    if (c === 'unavailable') return 'Sem internet agora. O app envia assim que a conexão voltar.';
    if (c === 'unauthenticated') return 'Falha de login. Feche e abra o app.';
    return 'Não consegui salvar. Tente de novo.';
  };
  const fail = e => { console.error(e); U.toast(friendly(e), 'warn'); };

  /* ---------- Escutas em tempo real ---------- */
  const subs = {};
  function sub(name, query, fn) {
    if (subs[name]) return;
    subs[name] = query.onSnapshot(snap => { fn(snap); emit(); }, err => console.warn('[' + name + ']', err.code || err.message));
  }
  function unsub(name, reset) { if (subs[name]) { subs[name](); delete subs[name]; if (reset) reset(); } }
  const docs = snap => snap.docs.map(d => Object.assign({ id: d.id }, d.data()));

  function startPublic() {
    const cut = new Date(); cut.setDate(cut.getDate() - 45);
    sub('events', db.collection('events').where('start', '>=', U.iso(cut)).orderBy('start'), snap => { st.events = docs(snap); });
    sub('schedule', db.doc('schedule/main'), d => { st.schedule = d.exists && Array.isArray(d.data().items) ? d.data().items : []; });
    sub('club', db.doc('club/main'), d => { st.club = d.exists ? d.data() : {}; });
    sub('notices', db.collection('notices').orderBy('ts', 'desc').limit(5), snap => {
      st.rawNotifs = snap.docs.map(d => { const x = d.data(); return { id: d.id, title: x.title || '', body: x.body || '', kind: x.kind || 'aviso', aud: 'all', ts: iso(x.ts) || new Date().toISOString() }; });
      markRead();
    });
  }
  function markRead() { st.notifs = st.rawNotifs.map(n => Object.assign({}, n, { read: n.ts <= prefs.lastRead })); }

  function startRoleListeners() {
    const roles = st.session ? st.session.roles : [];
    const adm = roles.indexOf('adm') >= 0, com = adm || roles.indexOf('comunicador') >= 0, dbv = adm || roles.indexOf('lider_dbv') >= 0;
    unsub('rsvps'); st.rsvps = [];
    if (com) sub('rsvps', db.collection('rsvps').orderBy('ts', 'desc').limit(1000), snap => { st.rsvps = docs(snap); });
    else if (st.uid) sub('rsvps', db.collection('rsvps').where('uid', '==', st.uid), snap => { st.rsvps = docs(snap); });
    if (dbv) sub('requests', db.collection('requests').orderBy('created', 'desc').limit(400), snap => { st.requests = docs(snap).map(r => Object.assign(r, { created: iso(r.created) || new Date().toISOString() })); });
    else unsub('requests', () => { st.requests = []; });
    if (adm) {
      sub('leaders', db.collection('leaders'), snap => { st.leaders = docs(snap).map(l => ({ email: l.id, name: l.name || '', roles: l.roles || [], active: l.active !== false })); });
      sub('adms', db.collection('adms'), snap => { st.adms = docs(snap).map(a => ({ email: a.id, name: a.name || a.id })); });
    } else { unsub('leaders', () => { st.leaders = []; }); unsub('adms', () => { st.adms = []; }); }
  }

  /* ---------- Entrada: anônima para membros, Google para líderes ---------- */
  async function accountFor(user) {
    if (!user || user.isAnonymous || !user.email) return null;
    const email = user.email.toLowerCase();
    try {
      const [a, l] = await Promise.all([db.doc('adms/' + email).get(), db.doc('leaders/' + email).get()]);
      let acc = null;
      if (a.exists) acc = { email, name: a.data().name || user.displayName || email, roles: ['adm'] };
      else if (l.exists && l.data().active !== false && (l.data().roles || []).length) acc = { email, name: l.data().name || user.displayName || email, roles: l.data().roles.slice() };
      if (acc) { prefs.acc = acc; savePrefs(); }
      return acc;
    } catch (e) {
      if (e && (e.code === 'unavailable' || e.code === 'failed-precondition') && prefs.acc && prefs.acc.email === email) return prefs.acc; // sem internet: usa o último cadastro conhecido
      console.warn('accountFor', e); return null;
    }
  }
  S.accountFor = accountFor;

  let booted = false;
  const finishBoot = () => { if (!booted) { booted = true; st.ready = true; emit(); } };
  setTimeout(finishBoot, 5000);

  auth.onAuthStateChanged(async user => {
    if (!user) { try { await auth.signInAnonymously(); } catch (e) { console.warn('anon', e.code); finishBoot(); } return; }
    st.uid = user.uid;
    if (user.isAnonymous) {
      st.session = null;
      if (st.mode === 'leader') { st.mode = null; prefs.mode = null; savePrefs(); }
    } else {
      const acc = await accountFor(user);
      if (!acc) {
        if (prefs.pendingLeader) { prefs.loginError = user.email; delete prefs.pendingLeader; }
        st.session = null; if (st.mode === 'leader') st.mode = null; prefs.mode = st.mode; savePrefs();
        try { await auth.signOut(); } catch (e) { /* ok */ }
        return;
      }
      const active = acc.roles.indexOf(prefs.active) >= 0 ? prefs.active : acc.roles[0];
      st.session = { email: acc.email, name: acc.name, roles: acc.roles, active };
      if (prefs.pendingLeader) { delete prefs.pendingLeader; st.mode = 'leader'; prefs.mode = 'leader'; prefs.active = active; savePrefs(); }
    }
    startRoleListeners();
    finishBoot(); emit();
    if (IASD.push && IASD.push.sync) IASD.push.sync();
  });
  startPublic();
  auth.getRedirectResult().catch(e => { if (e && e.code) U.toast('Não consegui entrar com o Google (' + e.code + ').', 'warn'); });
  S.prefs = prefs; S.savePrefs = savePrefs;
  S.takeLoginError = () => { const e = prefs.loginError || null; if (e) { delete prefs.loginError; savePrefs(); } return e; };

  /* ---------- Acesso ---------- */
  S.setMode = m => { st.mode = m; prefs.mode = m; savePrefs(); emit(); };
  S.login = (acc, role) => {
    st.session = { email: acc.email, name: acc.name, roles: acc.roles.slice(), active: role || acc.roles[0] };
    st.mode = 'leader'; prefs.mode = 'leader'; prefs.active = st.session.active; savePrefs();
    startRoleListeners(); emit();
  };
  S.setActive = role => { if (st.session) { st.session.active = role; prefs.active = role; savePrefs(); emit(); } };
  S.logout = async () => {
    st.session = null; st.mode = null; prefs.mode = null; delete prefs.acc; savePrefs(); emit();
    try { await auth.signOut(); } catch (e) { /* ok */ }
  };
  S.role = () => (st.session ? st.session.active : null);
  S.isLeader = () => st.mode === 'leader' && !!st.session;
  S.canManageEvent = ev => { const r = S.role(); if (r === 'adm') return true; return r === 'comunicador' && !!st.session && ev.by === st.session.email; };
  S.canSeeRsvps = () => { const r = S.role(); return S.isLeader() && (r === 'adm' || r === 'comunicador'); };

  /* ---------- Eventos ---------- */
  const evData = ev => {
    const d = {};
    ['title', 'cat', 'start', 'end', 'place', 'desc', 'img', 'link'].forEach(k => { if (ev[k] !== undefined) d[k] = String(ev[k] || ''); });
    if (ev.rsvp !== undefined) d.rsvp = !!ev.rsvp;
    if (d.start) { const ms = new Date(d.start).getTime(); if (!isNaN(ms)) d.startMs = ms; }
    return d;
  };
  S.sortedEvents = () => st.events.slice().sort((a, b) => a.start.localeCompare(b.start));
  S.upcoming = () => { const n = U.iso(new Date()); return S.sortedEvents().filter(e => (e.end || e.start) >= n); };
  S.addEvent = ev => {
    const ref = db.collection('events').doc();
    const data = Object.assign(evData(ev), { by: st.session ? st.session.email : '' });
    ref.set(data).catch(fail);
    return Object.assign({ id: ref.id }, data);
  };
  S.updateEvent = (id, patch) => { db.collection('events').doc(id).update(evData(patch)).catch(fail); };
  S.removeEvent = id => {
    db.collection('events').doc(id).delete().catch(fail);
    if (S.canSeeRsvps()) db.collection('rsvps').where('eventId', '==', id).get().then(snap => { const b = db.batch(); snap.forEach(d => b.delete(d.ref)); return b.commit(); }).catch(() => {});
  };

  /* ---------- Presença (só líderes veem a lista; cada pessoa vê a própria) ---------- */
  S.myRsvp = id => st.rsvps.find(r => r.eventId === id && r.uid === st.uid);
  S.rsvpCount = id => st.rsvps.filter(r => r.eventId === id).reduce((n, r) => n + (r.qty || 0), 0);
  S.rsvpList = id => st.rsvps.filter(r => r.eventId === id);
  S.setRsvp = (id, name, qty) => {
    if (!st.uid) { U.toast('Aguarde um instante e tente de novo.', 'warn'); return; }
    db.doc('rsvps/' + id + '_' + st.uid).set({ eventId: id, uid: st.uid, name: String(name).slice(0, 60), qty, ts: TS() }).catch(fail);
  };
  S.cancelRsvp = id => { if (st.uid) db.doc('rsvps/' + id + '_' + st.uid).delete().catch(fail); };

  /* ---------- Pedidos "Tenho interesse" dos Desbravadores ---------- */
  S.addRequest = r => {
    const ref = db.collection('requests').doc();
    const data = { type: r.type, name: r.name, birth: r.birth || '', guardian: r.guardian || '', phone: r.phone, email: r.email || '', msg: r.msg || '', status: 'nova', notes: '', created: TS() };
    ref.set(data).catch(fail);   // o envio automático (GitHub Actions) vê o pedido novo em poucos minutos e avisa a liderança, sem o nome da criança
    return { id: ref.id };
  };
  S.updateRequest = (id, patch) => { const p = {}; ['status', 'notes'].forEach(k => { if (patch[k] !== undefined) p[k] = patch[k]; }); db.doc('requests/' + id).update(p).catch(fail); };
  S.removeRequest = id => { db.doc('requests/' + id).delete().catch(fail); };
  S.removeNotice = id => { db.doc('notices/' + id).delete().catch(fail); };   // as regras só deixam ADM IAM e Comunicador apagarem

  /* ---------- Líderes (ADM IAM) ---------- */
  S.addLeader = l => { db.doc('leaders/' + l.email.toLowerCase()).set({ name: l.name, roles: l.roles, active: l.active !== false }).catch(fail); };
  S.updateLeader = (email, patch) => { db.doc('leaders/' + email.toLowerCase()).update(patch).catch(fail); };
  S.removeLeader = email => { db.doc('leaders/' + email.toLowerCase()).delete().catch(fail); };

  /* ---------- Programação fixa e clube ---------- */
  S.setSchedule = list => { db.doc('schedule/main').set({ items: list.map(x => ({ id: String(x.id), day: x.day, time: x.time, title: x.title })), updatedAt: TS() }).catch(fail); };
  S.setClub = patch => { db.doc('club/main').set(patch, { merge: true }).catch(fail); };

  /* ---------- Notificações ---------- */
  S.audMatch = () => true;
  S.myNotifs = () => st.notifs;
  S.unread = () => st.notifs.filter(n => !n.read).length;
  S.markAllRead = () => { prefs.lastRead = st.rawNotifs.reduce((m, n) => (n.ts > m ? n.ts : m), prefs.lastRead); savePrefs(); markRead(); emit(); };
  /* Acorda o envio na hora: logo depois de gravar o pedido na fila, o app pede ao GitHub para rodar o envio agora, sem esperar
     o relógio de 5 em 5 minutos. O token do GitHub (só "Actions" deste repositório) fica no Firestore, em config/dispatch, e só ADM IAM e
     Comunicador conseguem ler. Fica só na memória, nunca no aparelho. Sem o token, ou se der qualquer erro, nada muda: o envio
     automático pega o pedido no próximo ciclo. */
  async function wake() {
    try {
      if (!st.dispatch) { const d = await db.doc('config/dispatch').get(); st.dispatch = d.exists ? d.data() : {}; }
      const c = st.dispatch, repo = String(c.repo || ''), wf = String(c.workflow || 'push.yml'), ref = String(c.ref || 'main');
      if (typeof c.token !== 'string' || c.token.length < 20 || !/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w.-]+\.ya?ml$/.test(wf) || !/^[\w./-]{1,60}$/.test(ref)) return false;
      const r = await fetch('https://api.github.com/repos/' + repo + '/actions/workflows/' + wf + '/dispatches', {
        method: 'POST', headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, body: JSON.stringify({ ref })
      });
      if (r.status !== 204) console.warn('envio na hora: o GitHub respondeu', r.status);   // 401 = token vencido ou errado; 403/404 = sem permissão em Actions ou repositório errado
      if (r.status === 401 || r.status === 403 || r.status === 404) st.dispatch = { off: true };   // para de tentar nesta sessão
      return r.status === 204;
    } catch (e) { return false; }
  }
  /* Pede um aviso a todos. O app grava um "pedido" na fila (as regras só deixam ADM IAM e Comunicador gravarem aqui);
     o envio automático (GitHub Actions) manda o push e grava no histórico: na hora, se o token acima existir; senão, em poucos minutos. */
  S.notify = async n => {
    if (!st.session || !st.session.email) return null;
    const data = { kind: n.kind === 'evento' ? 'evento' : 'aviso', title: String(n.title || '').slice(0, 120), body: String(n.body || '').slice(0, 200), by: st.session.email, created: TS() };
    if (n.eventId) data.eventId = String(n.eventId);
    try { await db.collection('outbox').doc().set(data); wake(); return { ok: true }; }   // só depois de gravar: o envio precisa achar o pedido na fila
    catch (e) { console.warn('notify', e); U.toast('Salvei, mas não consegui pedir o aviso agora.', 'warn'); return null; }
  };
})();
