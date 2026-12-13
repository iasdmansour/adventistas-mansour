/* Peças de interface usadas em várias telas. */
(function () {
  const { U, CATS } = IASD;
  const { esc, ic } = U;
  const ui = IASD.ui;

  ui.cat = id => CATS[id] || CATS.outros;
  ui.catChip = id => '<span class="chip cat" style="--c:' + ui.cat(id).c1 + '">' + esc(ui.cat(id).label) + '</span>';

  ui.eventRow = ev => {
    const d = new Date(ev.start), c = ui.cat(ev.cat);
    return '<button class="ev-row" data-act="evOpen" data-id="' + esc(ev.id) + '">' +
      '<span class="ev-date" style="--c1:' + c.c1 + ';--c2:' + c.c2 + '"><b>' + d.getDate() + '</b><i>' + U.fmt(d, { month: 'short' }).replace('.', '') + '</i></span>' +
      '<span class="ev-main"><b class="ev-t">' + esc(ev.title) + '</b><span class="ev-m"><span>' + ic('clock') + U.time(d) + '</span>' +
      (ev.place ? '<span>' + ic('pin') + esc(ev.place) + '</span>' : '') + '</span></span>' +
      '<span class="ev-tags">' + (ev.sample ? '<span class="chip ghost">Exemplo</span>' : '') + (ev.rsvp ? '<span class="chip ok">Presença</span>' : '') + '</span></button>';
  };

  /* Grade da Criação (Manual de Marca): seis colunas iguais para o conteúdo, em faixas alternadas bem suaves, e a sétima, a do sábado,
     preenchida com a cor da marca e só com o símbolo oficial. A sétima coluna é desenhada no CSS (::before e ::after do herói). */
  ui.grade = cls => '<div class="hero-bg ' + (cls || '') + '" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b><i></i><i></i></div>';

  ui.empty = (icon, title, text) => '<div class="empty">' + ic(icon) + '<b>' + esc(title) + '</b><p>' + esc(text) + '</p></div>';

  ui.seg = (items, active, act) => '<div class="seg" role="tablist">' + items.map(i =>
    '<button role="tab" aria-selected="' + (i.id === active) + '" class="' + (i.id === active ? 'on' : '') + '" data-act="' + act + '" data-v="' + esc(i.id) + '">' + (i.icon ? ic(i.icon) : '') + esc(i.label) + '</button>').join('') + '</div>';

  ui.chips = (items, active, act) => '<div class="chips" role="tablist">' + items.map(i =>
    '<button class="chip pick ' + (i.id === active ? 'on' : '') + '" role="tab" aria-selected="' + (i.id === active) + '" data-act="' + act + '" data-v="' + esc(i.id) + '">' + esc(i.label) + '</button>').join('') + '</div>';

  ui.nextOcc = (it, now) => {
    now = now || new Date();
    const hm = it.time.split(':').map(Number);
    const d = new Date(now); d.setHours(hm[0], hm[1], 0, 0);
    d.setDate(d.getDate() + ((it.day - d.getDay() + 7) % 7));
    if (d < now) d.setDate(d.getDate() + 7);
    return d;
  };

  ui.notifIcon = k => ({ evento: 'calendar', aviso: 'megaphone', lembrete: 'clock', solicitacao: 'compass', sistema: 'bell' }[k] || 'bell');

  ui.demoTag = text => IASD.CONFIG.demo ? '<span class="chip ghost demo-tag">' + esc(text || 'Exemplo') + '</span>' : '';

  ui.fld = (label, inner, hint) => '<label class="fld"><span class="fld-l">' + label + '</span>' + inner + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
})();
