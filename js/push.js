/* Notificações push (Firebase Cloud Messaging). O aparelho recebe um token e o guarda no Firestore ("pushTokens").
   O envio automático (GitHub Actions) lê esses aparelhos e manda os avisos. Líderes gravam também o e-mail: as regras só
   aceitam o e-mail da própria pessoa, e é ele que decide quem recebe os avisos da liderança dos Desbravadores.
   O resultado da última tentativa fica no aparelho (iasd-push-status) e aparece na página diag.html. */
(function () {
  'use strict';
  const S = IASD.store, U = IASD.U, FB = self.IASD_FIREBASE || {};
  let messaging = null, lastKey = '', lastAt = 0, inflight = null;
  const wait = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tempo esgotado')), ms))]);
  const status = (ok, msg) => { try { localStorage.setItem('iasd-push-status', JSON.stringify({ ok, msg, at: Date.now() })); } catch (e) { /* ok */ } };

  async function supported() {
    try { return !!FB.vapidKey && 'serviceWorker' in navigator && 'Notification' in window && await firebase.messaging.isSupported(); } catch (e) { return false; }
  }
  async function getToken() {
    if (!(await supported())) { status(false, 'este navegador não recebe avisos, ou a vapidKey está vazia no firebase-config.js'); return null; }
    if (Notification.permission !== 'granted') { status(false, 'permissão de notificações: ' + Notification.permission); return null; }
    if (!messaging) {
      messaging = firebase.messaging();
      messaging.onMessage(p => { const d = (p && p.data) || {}; if (d.title) U.banner({ title: d.title, body: d.body || '' }); }); // app aberto: mostra o aviso por dentro
    }
    const reg = await wait(navigator.serviceWorker.ready, 8000);
    return messaging.getToken({ vapidKey: FB.vapidKey, serviceWorkerRegistration: reg });
  }
  async function sha256hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function run() {
    try {
      const user = S.auth && S.auth.currentUser;
      if (!user || !S.db) { status(false, 'sem login neste aparelho (o login anônimo do Firebase precisa estar ativado)'); return false; }
      const tk = await getToken(); if (!tk) return false;
      const email = !user.isAnonymous && user.email ? String(user.email).toLowerCase() : '';
      const key = tk + '|' + user.uid + '|' + email;
      if (key === lastKey && Date.now() - lastAt < 60000) return true;   // mesma tela acabou de gravar: não repete em seguida
      const data = { token: tk, uid: user.uid, ts: firebase.firestore.FieldValue.serverTimestamp() };
      if (email) data.email = email;
      await wait(S.db.doc('pushTokens/' + await sha256hex(tk)).set(data), 10000);   // um documento por aparelho (o nome é o hash do token)
      lastKey = key; lastAt = Date.now();
      status(true, 'registrado');
      return true;
    } catch (e) {
      status(false, ((e && e.code) ? e.code + ' ' : '') + ((e && e.message) || e));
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
