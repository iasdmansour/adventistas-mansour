/* Utilitários gerais: escape de texto, datas, folhas (sheets), avisos e animações. */
window.IASD = window.IASD || { views: {}, acts: {}, forms: {}, ui: {} };
(function () {
  'use strict';
  const U = {};
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => MAP[c]);
  U.nl = s => U.esc(s).replace(/\n/g, '<br>');
  U.$ = (s, r) => (r || document).querySelector(s);
  U.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  U.ic = (n, c) => '<svg class="ic ' + (c || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>';
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const p2 = n => String(n).padStart(2, '0');
  U.p2 = p2;
  U.iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  U.ymd = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  U.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  U.fmt = (d, o) => new Intl.DateTimeFormat('pt-BR', o).format(d);
  U.sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  U.cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  U.time = d => U.fmt(d, { hour: '2-digit', minute: '2-digit' });
  U.relDay = (d, now) => {
    now = now || new Date();
    const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const n = Math.round((b - a) / 864e5);
    if (n === 0) return 'hoje';
    if (n === 1) return 'amanhã';
    if (n > 1 && n < 7) return U.fmt(d, { weekday: 'long' });
    return U.fmt(d, { day: 'numeric', month: 'short' }).replace('.', '');
  };
  U.age = iso => {
    const b = new Date(iso + 'T00:00:00'), n = new Date();
    let a = n.getFullYear() - b.getFullYear();
    const m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--;
    return a;
  };
  U.digits = s => String(s || '').replace(/\D/g, '');
  U.maskPhone = v => {
    const d = U.digits(v).slice(0, 11);
    if (d.length <= 2) return d ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  };
  U.wa = (phone, text) => {
    let d = U.digits(phone);
    if (d.length <= 11) d = '55' + d;
    return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '');
  };
  U.safeImg = u => (/^(https:\/\/|data:image\/(webp|jpeg|png);base64,)/.test(u || '') ? u : '');
  U.safeUrl = u => (/^https:\/\//.test(u || '') ? u : '');

  /* Aviso rápido */
  U.toast = (msg, kind) => {
    const w = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    w.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 3400);
  };

  /* Notificação simulada (banner no topo) */
  U.banner = n => {
    const w = document.getElementById('banners');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'push';
    b.innerHTML = '<span class="push-ic">' + U.ic('bell') + '</span><span class="push-tx"><b>' + U.esc(n.title) + '</b><span>' + U.esc(n.body || '') + '</span></span><span class="push-now">agora</span>';
    b.addEventListener('click', () => { b.remove(); if (IASD.acts.bell) IASD.acts.bell(); });
    w.appendChild(b);
    setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 320); }, 5600);
  };

  /* Folha inferior (sheet) */
  U.sheet = (html, opts) => {
    opts = opts || {};
    const layer = document.getElementById('layer');
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML = '<div class="sheet-bg" data-close></div><div class="sheet ' + (opts.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + U.esc(opts.label || 'Janela') + '"><div class="sheet-grip" data-close></div><div class="sheet-body">' + html + '</div></div>';
    layer.appendChild(wrap);
    const prev = document.activeElement;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); if (prev && prev.focus && document.contains(prev)) prev.focus(); }, 200);
      if (opts.onClose) opts.onClose();
    };
    wrap.close = close;
    wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    const first = wrap.querySelector('.sheet-body input:not([type=hidden]),.sheet-body textarea,.sheet-body select,.sheet-body .btn');
    if (first && !opts.noFocus) setTimeout(() => first.focus({ preventScroll: true }), 60);
    const api = { el: wrap, close, $: s => wrap.querySelector(s), $$: s => Array.from(wrap.querySelectorAll(s)) };
    if (opts.onMount) opts.onMount(api);
    return api;
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const l = document.getElementById('layer');
      const last = l && l.lastElementChild;
      if (last && last.close) last.close();
    }
  });

  U.confirm = (title, msg, ok, danger) => new Promise(res => {
    let done = false;
    const fin = v => { if (!done) { done = true; res(v); } };
    const s = U.sheet('<h2 class="sh-t">' + U.esc(title) + '</h2><p class="muted">' + U.esc(msg) + '</p><div class="row end gap mt"><button class="btn ghost" data-close>Cancelar</button><button class="btn ' + (danger ? 'danger' : '') + '" id="c-ok">' + U.esc(ok || 'Confirmar') + '</button></div>', { label: title, onClose: () => fin(false) });
    s.$('#c-ok').onclick = () => { fin(true); s.close(); };
  });

  /* Marca do app (criada para este projeto): sol nascente sobre um "A" de telhado. */
  /* Imagens do app: viram codigo (data URI) em assets.js. Sem arquivo, o espaco fica reservado so na pre-visualizacao. */
  U.asset = id => { const v = (IASD.ASSETS || {})[id]; return /^data:image\/(webp|png|jpeg);base64,/.test(v || '') ? v : ''; };
  U.slotInfo = id => (IASD.SLOTS || []).find(x => x.id === id) || { id, label: id, hint: '', alt: '' };
  U.slot = (id, cls) => {
    const src = U.asset(id), i = U.slotInfo(id);
    if (src) return '<figure class="asset ' + (cls || '') + '"><img src="' + src + '" alt="' + U.esc(i.alt || i.label) + '" decoding="async"></figure>';
    if (!(IASD.CONFIG && IASD.CONFIG.demo)) return '';
    return '<div class="slot-ph ' + (cls || '') + '" role="img" aria-label="Espaço reservado: ' + U.esc(i.label) + '">' + U.ic('image') + '<b>' + U.esc(i.label) + '</b>' + (i.hint ? '<span>' + U.esc(i.hint) + '</span>' : '') + '</div>';
  };
  /* Logos oficiais de uma cor: o desenho nao e alterado; so a cor (cor solida) vem do CSS, como o Manual de Marca permite. */
  U.mono = (id, cls, label) => U.asset(id)
    ? '<span class="mono ' + (cls || '') + '" role="img" aria-label="' + U.esc(label || U.slotInfo(id).alt) + '" style="--m:var(--m-' + id + ');aspect-ratio:var(--r-' + id + ')"></span>'
    : '';
  U.mark = cls => U.mono('logo', 'mark ' + (cls || ''));

  /* Contador animado: o texto já nasce com o valor final. */
  U.countUp = el => {
    const to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || '0', 10), suf = el.dataset.suf || '';
    const f = v => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { el.textContent = f(to); return; }
    const t0 = performance.now(), D = 1700;
    (function step(t) {
      const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3);
      el.textContent = f(to * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  };

  /* Revela elementos ao rolar. Eles já estão visíveis; a animação só reforça a entrada. */
  U.reveal = root => {
    if (!('IntersectionObserver' in window)) return;
    const scroller = root.classList.contains('view') ? root : root.closest('.view');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('in');
      if (el.dataset.to) U.countUp(el);
      io.unobserve(el);
    }), { root: scroller || null, threshold: 0.18 });
    root.querySelectorAll('.rv,.draw-wrap,[data-to]').forEach(el => io.observe(el));
  };

  /* Reduz uma foto no próprio aparelho para caber no banco de dados (sem Storage pago). */
  U.compressImage = async (file, maxSide, maxKB) => {
    maxSide = maxSide || 960; maxKB = maxKB || 105;
    const bmp = await createImageBitmap(file);
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    const limit = maxKB * 1024 / 0.75;               // tamanho do texto da imagem (base64)
    let side = maxSide, out = '';
    for (let round = 0; round < 6; round++) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      let type = 'image/webp', q = 0.78;
      out = c.toDataURL(type, q);
      if (out.indexOf('data:image/webp') !== 0) { type = 'image/jpeg'; out = c.toDataURL(type, q); }
      while (out.length > limit && q > 0.4) { q -= 0.08; out = c.toDataURL(type, q); }
      if (out.length <= limit) return out;
      side = Math.round(side * 0.8);                  // ainda grande: diminui as dimensões e tenta de novo
    }
    throw new Error('image-too-large');
  };

  U.csv = rows => rows.map(r => r.map(c => {
    c = String(c == null ? '' : c);
    if (/^[=+\-@\t\r]/.test(c)) c = "'" + c;
    return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
  }).join(',')).join('\r\n');

  U.copy = async t => {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      try { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (_) { return false; }
    }
  };
  U.download = (name, text, mime) => {
    const b = new Blob([text], { type: mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
  };

  /* Imagem que falha ao carregar some e deixa o fundo em gradiente. */
  document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') e.target.classList.add('bad'); }, true);

  IASD.U = U;
})();
