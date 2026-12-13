/* Parte PWA: registra o service worker e reage a mudanças de instalação e de permissão. */
(function () {
  'use strict';
  const rerender = () => { if (IASD.app) IASD.app.render(); };
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e)));
  try {
    navigator.permissions.query({ name: 'notifications' }).then(p => { p.onchange = () => { rerender(); if (p.state === 'granted' && IASD.push) IASD.push.register(); }; }).catch(() => {});
  } catch (e) { /* sem suporte */ }
  try { const m = matchMedia('(display-mode: standalone)'); if (m.addEventListener) m.addEventListener('change', rerender); } catch (e) { /* ok */ }
  window.addEventListener('online', () => { if (IASD.push) IASD.push.sync(); });
})();
