/* Notificações push (Web Push padrão do navegador, sem Firebase Messaging). O aparelho cria uma "inscrição" no serviço de push do
   próprio navegador e o app a guarda no Firestore ("pushTokens"). O envio automático (GitHub Actions) lê esses aparelhos e manda
   os avisos. Líderes gravam também o e-mail: as regras só aceitam o e-mail da própria pessoa, e é ele que decide quem recebe os
   avisos da liderança dos Desbravadores. O resultado da última tentativa fica no aparelho (iasd-push-status) e aparece na diag.html. */
(function () {
  'use strict';
  const S = IASD.store, FB = self.IASD_FIREBASE || {};
  let lastKey = '', lastAt = 0, inflight = null;
  const wait = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tempo esgotado')), ms))]);
  const status = (ok, msg) => { try { localStorage.setItem('iasd-push-status', JSON.stringify({ ok, msg, at: Date.now() })); } catch (e) { /* ok */ } };
  const bytes = b64 => { const raw = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };
  const b64u = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  function supported() { return !!FB.vapidKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }

  /* A inscrição só serve se foi criada com a chave VAPID de hoje (a pública do firebase-config.js). Se for de outra chave, refaz. */
  function sameKey(sub, key) {
    try {
      if (localStorage.getItem('iasd-push-key') === FB.vapidKey) return true;
      const k = sub.options && sub.options.applicationServerKey;
      if (!k) return false;
      const a = new Uint8Array(k); return a.length === key.length && a.every((v, i) => v === key[i]);
    } catch (e) { return false; }
  }
  async function getSub() {
    if (!supported()) { status(false, 'este navegador não recebe avisos, ou a vapidKey está vazia no firebase-config.js'); return null; }
    if (Notification.permission !== 'granted') { status(false, 'permissão de notificações: ' + Notification.permission); return null; }
    const reg = await wait(navigator.serviceWorker.ready, 8000), key = bytes(FB.vapidKey);
    let sub = await reg.pushManager.getSubscription();
    if (sub && !sameKey(sub, key)) { await sub.unsubscribe().catch(() => {}); sub = null; }
    if (!sub) {
      sub = await wait(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }), 20000);
      try { localStorage.setItem('iasd-push-key', FB.vapidKey); } catch (e) { /* ok */ }
    }
    return sub;
  }
  function toToken(sub) {
    const j = (typeof sub.toJSON === 'function' && sub.toJSON()) || {}, k = j.keys || {};
    const p = k.p256dh || (sub.getKey && sub.getKey('p256dh') && b64u(sub.getKey('p256dh'))), a = k.auth || (sub.getKey && sub.getKey('auth') && b64u(sub.getKey('auth')));
    if (!sub.endpoint || !p || !a) throw new Error('inscrição incompleta');
    return JSON.stringify({ e: sub.endpoint, p, a });
  }
  async function sha256hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function run() {
    try {
      const user = S.auth && S.auth.currentUser;
      if (!user || !S.db) { status(false, 'sem login neste aparelho (o login anônimo do Firebase precisa estar ativado)'); return false; }
      const sub = await getSub(); if (!sub) return false;
      const tk = toToken(sub);
      const email = !user.isAnonymous && user.email ? String(user.email).toLowerCase() : '';
      const key = tk + '|' + user.uid + '|' + email;
      if (key === lastKey && Date.now() - lastAt < 60000) return true;   // mesma tela acabou de gravar: não repete em seguida
      const data = { token: tk, uid: user.uid, ts: firebase.firestore.FieldValue.serverTimestamp() };
      if (email) data.email = email;
      await wait(S.db.doc('pushTokens/' + await sha256hex(sub.endpoint)).set(data), 10000);   // um documento por aparelho (o nome é o hash do endereço da inscrição)
      lastKey = key; lastAt = Date.now();
      status(true, 'registrado');
      return true;
    } catch (e) {
      let msg = ((e && e.code) ? e.code + ' ' : '') + ((e && e.message) || e);
      if (e && e.code === 'permission-denied') msg += ' (as regras do Firestore estão desatualizadas: publique de novo o firestore.rules do projeto)';
      status(false, msg);
      console.warn('push', (e && e.message) || e);
      return false;
    }
  }

  IASD.push = {
    /* Grava o aparelho a cada abertura do app (é só um documento): se ele for apagado no banco, volta sozinho. */
    register() { if (!inflight) inflight = run().finally(() => { inflight = null; }); return inflight; },
    sync() { return ('Notification' in window && Notification.permission === 'granted') ? IASD.push.register() : Promise.resolve(false); }
  };
})();
