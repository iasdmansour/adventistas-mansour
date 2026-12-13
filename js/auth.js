/* Entrada dos líderes com a conta Google. Só entra quem o ADM IAM cadastrou (ou quem está em /adms no Firebase). */
(function () {
  'use strict';
  const S = IASD.store;
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  IASD.auth = {
    /* Devolve { acc, email } | { redirect: true } | { cancelled: true } */
    async signIn() {
      const auth = S.auth;
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const viaRedirect = async () => { S.prefs.pendingLeader = true; S.savePrefs(); await auth.signInWithRedirect(provider); return { redirect: true }; };
      if (isIOS()) return viaRedirect();            // iPhone: janelas pop-up não funcionam bem no app instalado
      try {
        const cred = await auth.signInWithPopup(provider);
        const acc = await S.accountFor(cred.user);
        return { acc, email: cred.user.email || '' };
      } catch (e) {
        if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return { cancelled: true };
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return viaRedirect();
        throw e;
      }
    }
  };
})();
