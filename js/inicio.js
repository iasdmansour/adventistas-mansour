/* Início: capa da igreja com programação, próximo evento e localização. */
(function () {
  const { U, store: S, CONFIG: C, ROLES } = IASD;
  const { esc, ic } = U;
  const DOW = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

  IASD.views.inicio = {
    html() {
      const now = new Date(), st = S.state;
      const sched = st.schedule.map(i => ({ i, d: IASD.ui.nextOcc(i, now) })).sort((a, b) => a.d - b.d);
      const next = sched[0];
      const evs = S.upcoming().slice(0, 3);
      const today = U.cap(U.fmt(now, { weekday: 'long', day: 'numeric', month: 'long' }));
      const leader = S.isLeader();
      return '<div class="page home">' +
        '<section class="hero hero-home">' +
        IASD.ui.grade() +
        '<p class="eyebrow">Paz do Senhor!</p>' +
        '<h1>' + esc(C.churchName) + ' <span>' + esc(C.neighborhood) + '</span></h1>' +
        '<p class="hero-sub">' + esc(today) + '</p>' +
        (next ? '<div class="hero-chip">' + ic('clock') + '<span>Próximo: <b>' + esc(next.i.title) + '</b>, ' + esc(U.relDay(next.d)) + ' às ' + U.time(next.d) + '</span></div>' : '') +
        '</section>' +

        (leader ? '<a class="leader-banner rv" href="#painel">' + ic(ROLES[S.role()].icon) + '<span><b>Você está como ' + esc(ROLES[S.role()].label) + '</b><small>Abra o Painel para gerenciar.</small></span>' + ic('chev-r') + '</a>' : '') +

        '<div class="quick rv">' +
        '<a class="q" href="#dizimos"><span class="q-i">' + ic('heart') + '</span><b>Dízimos e ofertas</b></a>' +
        '<a class="q" href="#eventos"><span class="q-i">' + ic('calendar') + '</span><b>Eventos</b></a>' +
        '<a class="q" href="#desbravadores"><span class="q-i">' + ic('compass') + '</span><b>Desbravadores</b></a>' +
        '<a class="q" href="' + esc(C.mapsUrl) + '" target="_blank" rel="noopener noreferrer"><span class="q-i">' + ic('pin') + '</span><b>Como chegar</b></a></div>' +

        '<section class="card rv"><div class="card-h"><h2>Programação semanal</h2>' + (st.scheduleSample ? '<span class="chip ghost">Exemplo</span>' : '') + '</div>' +
        (sched.length ? '<ul class="sched">' + sched.map(x => '<li><span class="s-d">' + DOW[x.i.day] + '</span><span class="s-t">' + esc(x.i.title) + '</span><span class="s-h">' + esc(x.i.time) + '</span></li>').join('') + '</ul>' : '<p class="muted">Os horários dos cultos aparecem aqui assim que a igreja cadastrar.</p>') +
        (st.scheduleSample ? '<p class="fine">Horários de exemplo. O Comunicador ou o ADM IAM ajustam em Painel, Cultos.</p>' : '') + '</section>' +

        '<section class="rv"><div class="card-h pad"><h2>Próximos eventos</h2><a class="more" href="#eventos">Ver todos ' + ic('chev-r') + '</a></div>' +
        (evs.length ? '<div class="ev-list">' + evs.map(IASD.ui.eventRow).join('') + '</div>' : IASD.ui.empty('calendar', 'Nenhum evento por enquanto', 'Quando a igreja marcar algo, você recebe um aviso.')) + '</section>' +

        '<section class="card rv place">' + U.slot('fachada', 'wide') + '<h2>Onde estamos</h2>' +
        '<p class="addr">' + ic('pin') + '<span>' + esc(C.address) + '</span></p>' +
        '<div class="row gap wrap"><a class="btn sm" href="' + esc(C.mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + ic('ext') + ' Abrir no mapa</a>' +
        '<a class="btn ghost sm" href="https://instagram.com/' + esc(C.instagram) + '" target="_blank" rel="noopener noreferrer">' + ic('link') + ' @' + esc(C.instagram) + '</a>' +
        (C.whatsapp ? '<a class="btn ghost sm" href="' + esc(U.wa(C.whatsapp, 'Olá! Vim pelo app da igreja.')) + '" target="_blank" rel="noopener noreferrer">' + ic('chat') + ' WhatsApp</a>' : '') + '</div>' +
        '<p class="fine">Igreja ligada à ' + esc(C.mission) + '.</p></section>' +
        '</div>';
    },
    mount(el) { U.reveal(el); }
  };
})();
