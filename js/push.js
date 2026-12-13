/* Notificações push (Firebase Cloud Messaging). O aparelho recebe um token e o guarda no Firestore ("pushTokens").
   O envio automático (GitHub Actions) lê esses aparelhos e manda os avisos. Líderes gravam também o e-mail: as regras só
   aceitam o e-mail da própria pessoa, e é ele que decide quem recebe os avisos da liderança dos Desbravadores. */
(function () {
  'use strict';
  const S = IASD.store, U = IASD.U, FB = self.IASD_FIREBASE || {};
  const REG = 'iasd-fcm-reg', SIX_HOURS = 6 * 3600e3;
  let messaging = null, lastKey = '', lastAt = 0;
  const wait = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tempo esgotado')), ms))]);

  async function supported() {
    try { return !!FB.vapidKey && 'serviceWorker' in navigator && 'Notification' in window && await firebase.messaging.isSupported(); } catch (e) { return false; }
  }
  async function getToken() {
    if (!(await supported()) || Notification.permission !== 'granted') return null;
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

  IASD.push = {
    async register() {
      try {
        const user = S.auth && S.auth.currentUser; if (!user || !S.db) return false;
        const tk = await getToken(); if (!tk) return false;
        const email = !user.isAnonymous && user.email ? String(user.email).toLowerCase() : '';
        const key = tk + '|' + user.uid + '|' + email;
        if (key === lastKey && Date.now() - lastAt < 60000) return true;
        let saved = null; try { saved = JSON.parse(localStorage.getItem(REG) || 'null'); } catch (e) { /* ok */ }
        if (saved && saved.key === key && Date.now() - saved.at < SIX_HOURS) { lastKey = key; lastAt = Date.now(); return true; }   // mesmo aparelho e mesma pessoa: não precisa gravar de novo
        const data = { token: tk, uid: user.uid, ts: firebase.firestore.FieldValue.serverTimestamp() };
        if (email) data.email = email;
        await wait(S.db.doc('pushTokens/' + await sha256hex(tk)).set(data), 10000);   // um documento por aparelho (o nome é o hash do token)
        lastKey = key; lastAt = Date.now();
        try { localStorage.setItem(REG, JSON.stringify({ key, at: lastAt })); } catch (e) { /* ok */ }
        return true;
      } catch (e) { console.warn('push', e.message || e); return false; }
    },
    sync() { return ('Notification' in window && Notification.permission === 'granted') ? IASD.push.register() : Promise.resolve(false); }
  };
})();
