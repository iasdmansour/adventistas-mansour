/* Quem somos: história da igreja no mundo e no Brasil, símbolos, crenças e a igreja do Mansour, com animações. */
(function () {
  const { U, CONFIG: C } = IASD;
  const { esc, ic } = U;
  const K = IASD.CONTENT;

  const SYM = {
    cross: '<path class="draw" pathLength="100" d="M32 6v52M17 22h30"/>',
    book: '<path class="draw" pathLength="100" d="M5 14c9-4 18-3 27 3 9-6 18-7 27-3v36c-9-4-18-3-27 3-9-6-18-7-27-3z"/><path class="draw d2" pathLength="100" d="M32 17v36"/>',
    flame: '<path class="draw flame" pathLength="100" d="M32 5c3 10 15 15 15 30a15 15 0 0 1-30 0c0-9 5-14 9-19 0 6 3 9 6 9 2-6 1-14 0-20z"/>',
    three: '<path class="draw" pathLength="100" d="M14 56V32M32 56V10M50 56V32"/><path class="draw d2" pathLength="100" d="M8 56h48"/><circle class="pulse" cx="32" cy="8" r="2.5"/>'
  };

  const tl = items => '<ol class="tl">' + items.map((x, i) => '<li class="rv" style="--i:' + i + '"><span class="tl-y">' + esc(x.y) + '</span><div class="tl-c"><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></li>').join('') + '</ol>';

  const fmtStat = s => s.to.toLocaleString('pt-BR', { minimumFractionDigits: s.dec, maximumFractionDigits: s.dec }) + s.suf;

  IASD.views['quem-somos'] = {
    html() {
      return '<div class="page about">' +
        '<section class="hero hero-about">' + IASD.ui.grade() + '' +
        '<p class="eyebrow">Quem somos</p><h1>Uma igreja, uma esperança</h1><p class="hero-sub">Do movimento que começou em 1844 até a nossa comunidade no Mansour.</p></section>' +

        '<nav class="jump" aria-label="Seções">' + [['mundo', 'No mundo'], ['brasil', 'No Brasil'], ['simbolos', 'Símbolos'], ['crencas', 'Crenças'], ['missao', 'Missão'], ['mansour', 'Mansour']].map(x => '<button class="chip pick" data-act="qJump" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</nav>' +

        '<section id="q-mundo" class="blk"><h2 class="sec">Uma igreja no mundo todo</h2>' +
        '<div class="stats">' + K.stats.map(s => '<div class="stat rv"><b data-to="' + s.to + '" data-dec="' + s.dec + '" data-suf="' + esc(s.suf) + '">' + esc(fmtStat(s)) + '</b><span>' + esc(s.label) + '</span><small>' + esc(s.note) + '</small></div>').join('') + '</div>' +
        '<h3 class="sub">Nossa história</h3>' + tl(K.world) + '</section>' +

        '<section id="q-brasil" class="blk"><h2 class="sec">Como chegamos ao Brasil</h2>' + tl(K.brazil) +
        '<h3 class="sub">Como a igreja se organiza</h3><ol class="levels">' + K.levels.map((l, i) => '<li class="rv" style="--i:' + i + '"><b>' + esc(l.t) + '</b><span>' + esc(l.d) + '</span></li>').join('') + '</ol></section>' +

        '<section id="q-simbolos" class="blk"><h2 class="sec">O que o símbolo da igreja diz</h2>' +
        '<div class="symbol-official rv">' + U.mono('simbolo', 'sym-big') + '<p class="fine">Símbolo oficial da Igreja Adventista do Sétimo Dia, usado sem alterações.</p></div>' +
        '<p class="lead">O símbolo reúne quatro ideias. Os ícones abaixo são só ilustrações simples para ajudar a entender cada uma, não fazem parte do símbolo oficial.</p>' +
        '<div class="syms">' + K.symbols.map(s => '<article class="sym draw-wrap"><svg viewBox="0 0 64 64" aria-hidden="true">' + SYM[s.id] + '</svg><h3>' + esc(s.t) + '</h3><p>' + esc(s.d) + '</p></article>').join('') + '</div></section>' +

        '<section id="q-crencas" class="blk"><h2 class="sec">O que cremos</h2><p class="lead">As 28 crenças fundamentais, resumidas. Toque para abrir.</p>' +
        K.beliefGroups.map((g, gi) => '<details class="bgroup rv"' + (gi === 0 ? ' open' : '') + '><summary><b>' + esc(g.t) + '</b><span>' + g.items.length + (g.items.length === 1 ? ' crença' : ' crenças') + '</span>' + ic('chev-d') + '</summary><ul>' +
          g.items.map(i => '<li><details class="bitem"><summary><span class="bn">' + i.n + '</span>' + esc(i.t) + '</summary><p>' + esc(i.d) + '</p></details></li>').join('') + '</ul></details>').join('') +
        '<p class="fine">Resumos curtos para o app. O texto completo das crenças está nos materiais oficiais da igreja.</p></section>' +

        '<section id="q-missao" class="blk"><h2 class="sec">Nossa missão</h2><blockquote class="mission rv">' + ic('flame') + '<p>' + esc(K.mission) + '</p></blockquote></section>' +

        '<section id="q-mansour" class="blk"><h2 class="sec">A igreja do Mansour</h2>' +
        '<div class="card rv place">' + U.slot('fachada', 'wide') + '<p class="addr">' + ic('pin') + '<span>' + esc(C.address) + '</span></p><p>Somos uma comunidade da ' + esc(C.mission) + ', em ' + esc(C.city) + '. Venha nos visitar no sábado e traga a sua família.</p>' +
        '<div class="row gap wrap"><a class="btn sm" href="' + esc(C.mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + ic('ext') + ' Como chegar</a><a class="btn ghost sm" href="https://instagram.com/' + esc(C.instagram) + '" target="_blank" rel="noopener noreferrer">' + ic('link') + ' @' + esc(C.instagram) + '</a><a class="btn ghost sm" href="#eventos">' + ic('calendar') + ' Ver eventos</a></div>' +
        ((U.asset('templo') || U.asset('lideranca') || C.demo) ? '<div class="duo">' + U.slot('templo', 'half') + U.slot('lideranca', 'half') + '</div>' : '') + '</div>' +
        '<details class="src"><summary>Fontes das informações ' + ic('chev-d') + '</summary><ul>' + K.sources.map(s => '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' + esc(s.t) + '</a></li>').join('') + '</ul></details></section>' +
        '</div>';
    },

    mount(el) {
      U.reveal(el);
      const tls = U.$$('.tl', el);
      const upd = () => {
        const r = el.getBoundingClientRect(), mid = r.top + r.height * 0.62;
        tls.forEach(t => {
          const b = t.getBoundingClientRect();
          t.style.setProperty('--p', Math.max(0, Math.min(1, (mid - b.top) / b.height)).toFixed(3));
        });
      };
      if (el._qh) el.removeEventListener('scroll', el._qh);
      el._qh = () => requestAnimationFrame(upd);
      el.addEventListener('scroll', el._qh, { passive: true });
      upd();
    }
  };

  IASD.acts.qJump = btn => {
    const t = document.getElementById('q-' + btn.dataset.v);
    if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
})();
