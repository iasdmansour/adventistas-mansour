/* Eventos: lista, calendário, detalhe, confirmação de presença e formulário de criação (usado pelo Painel). */
(function () {
  const { U, store: S, CATS, CONFIG: C } = IASD;
  const { esc, ic } = U;
  const A = IASD.acts, ui = IASD.ui;
  const V = { mode: 'list', cat: 'all', past: false, month: null, day: null };

  const catItems = () => [{ id: 'all', label: 'Todos' }].concat(Object.keys(CATS).map(k => ({ id: k, label: CATS[k].label })));
  const keep = ev => V.cat === 'all' || ev.cat === V.cat;

  function listHTML() {
    const n = U.iso(new Date());
    let evs = S.sortedEvents().filter(keep);
    const up = evs.filter(e => (e.end || e.start) >= n);
    const past = evs.filter(e => (e.end || e.start) < n).reverse();
    const groups = {};
    up.forEach(e => { const k = e.start.slice(0, 7); (groups[k] = groups[k] || []).push(e); });
    const html = Object.keys(groups).map(k => {
      const d = new Date(k + '-01T00:00:00');
      return '<h3 class="month">' + esc(U.cap(U.fmt(d, { month: 'long', year: 'numeric' }))) + '</h3><div class="ev-list">' + groups[k].map(ui.eventRow).join('') + '</div>';
    }).join('');
    return (html || ui.empty('calendar', 'Nenhum evento nesta categoria', 'Escolha outra categoria ou volte mais tarde.')) +
      (past.length ? '<button class="btn ghost sm center-btn" data-act="evPast">' + (V.past ? 'Esconder eventos passados' : 'Ver eventos passados (' + past.length + ')') + '</button>' : '') +
      (V.past ? '<div class="ev-list past">' + past.map(ui.eventRow).join('') + '</div>' : '');
  }

  function calData() {
    const now = new Date();
    const m = V.month || (V.month = new Date(now.getFullYear(), now.getMonth(), 1));
    const byDay = {};
    S.state.events.filter(keep).forEach(e => { const k = e.start.slice(0, 10); (byDay[k] = byDay[k] || []).push(e); });
    const first = new Date(m.getFullYear(), m.getMonth(), 1), cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(m.getFullYear(), m.getMonth(), 1 - first.getDay() + i), k = U.ymd(d), list = byDay[k] || [];
      cells.push('<button class="day ' + (d.getMonth() !== m.getMonth() ? 'out ' : '') + (U.sameDay(d, now) ? 'today ' : '') + (V.day === k ? 'sel ' : '') + '" data-act="evDay" data-d="' + k + '" aria-label="' + esc(U.fmt(d, { day: 'numeric', month: 'long' })) + (list.length ? ', ' + list.length + ' evento(s)' : '') + '"><b>' + d.getDate() + '</b><span class="dots">' + list.slice(0, 3).map(e => '<i style="background:' + ui.cat(e.cat).c1 + '"></i>').join('') + '</span></button>');
    }
    return { byDay, grid: '<div class="cal"><div class="cal-h"><button class="icon-btn" data-act="evMonth" data-v="-1" aria-label="Mês anterior">' + ic('chev-l') + '</button><b>' + esc(U.cap(U.fmt(m, { month: 'long', year: 'numeric' }))) + '</b><button class="icon-btn" data-act="evMonth" data-v="1" aria-label="Próximo mês">' + ic('chev-r') + '</button></div>' +
      '<div class="cal-w">' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => '<span>' + x + '</span>').join('') + '</div><div class="cal-g">' + cells.join('') + '</div></div>' };
  }

  function dayHTML(byDay, wide) {
    const sel = V.day ? (byDay[V.day] || []) : [];
    return (V.day ? '<h3 class="month">' + esc(U.cap(U.fmt(new Date(V.day + 'T00:00:00'), { weekday: 'long', day: 'numeric', month: 'long' }))) + '</h3>' + (sel.length ? '<div class="ev-list">' + sel.map(ui.eventRow).join('') + '</div>' : '<p class="muted">Sem eventos neste dia.</p>') : '<p class="muted center">' + (wide ? 'Escolha um dia no calendário para ver só os eventos dele.' : 'Toque em um dia para ver os eventos.') + '</p>');
  }

  const isWide = () => matchMedia('(min-width:900px)').matches;

  /* Computador: calendário fixo à esquerda; à direita, as categorias e a lista (ou só o dia escolhido). */
  function splitHTML() {
    const c = calData();
    const body = V.day ? dayHTML(c.byDay, true) + '<button class="btn ghost sm center-btn" data-act="evDay" data-d="' + esc(V.day) + '">Ver todos os eventos</button>' : listHTML();
    return '<div class="page ev-split"><aside class="ev-side">' + c.grid + dayHint() + '</aside><div class="ev-body">' + ui.chips(catItems(), V.cat, 'evCat') + body + '</div></div>';
  }
  const dayHint = () => V.day ? '' : '<p class="fine center mt">Escolha um dia no calendário para ver só os eventos dele.</p>';

  IASD.views.eventos = {
    html() {
      if (isWide()) return splitHTML();
      const c = calData();
      return '<div class="page"><div class="toolbar">' + ui.seg([{ id: 'list', label: 'Lista', icon: 'list' }, { id: 'cal', label: 'Calendário', icon: 'calendar' }], V.mode, 'evMode') + '</div>' +
        ui.chips(catItems(), V.cat, 'evCat') + (V.mode === 'list' ? listHTML() : c.grid + dayHTML(c.byDay, false)) + '</div>';
    },
    mount(el) { U.reveal(el); }
  };

  A.evMode = el => { V.mode = el.dataset.v; IASD.app.render(); };
  A.evCat = el => { V.cat = el.dataset.v; IASD.app.render(); };
  A.evPast = () => { V.past = !V.past; IASD.app.render(); };
  A.evMonth = el => { V.month = new Date(V.month.getFullYear(), V.month.getMonth() + parseInt(el.dataset.v, 10), 1); IASD.app.render(); };
  A.evDay = el => { V.day = V.day === el.dataset.d ? null : el.dataset.d; IASD.app.render(); };

  function detail(id) {
    const ev = S.state.events.find(e => e.id === id); if (!ev) return;
    const d = new Date(ev.start), e = ev.end ? new Date(ev.end) : null, c = ui.cat(ev.cat);
    const when = U.cap(U.fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })) + ', ' + U.time(d) + (e ? (U.sameDay(d, e) ? ' às ' + U.time(e) : ' até ' + U.fmt(e, { day: 'numeric', month: 'short' }).replace('.', '') + ', ' + U.time(e)) : '');
    const img = U.safeImg(ev.img), mine = S.myRsvp(ev.id), seeRsvps = S.canSeeRsvps && S.canSeeRsvps(), total = seeRsvps ? S.rsvpCount(ev.id) : 0, link = U.safeUrl(ev.link);
    const manage = S.isLeader() && S.canManageEvent(ev);
    const rsvp = !ev.rsvp ? '' : mine
      ? '<div class="rsvp ok">' + ic('check') + '<div><b>Presença confirmada</b><span>' + esc(mine.name) + ', ' + mine.qty + (mine.qty > 1 ? ' pessoas' : ' pessoa') + '</span></div><button class="btn ghost sm" data-act="rsvpCancel" data-id="' + esc(ev.id) + '">Cancelar</button></div>'
      : '<form class="rsvp" data-form="rsvp"><input type="hidden" name="id" value="' + esc(ev.id) + '"><b>Vai participar?</b><span class="muted">Avise a igreja para ajudar na organização.</span>' +
        '<div class="grid2">' + ui.fld('Seu nome', '<input name="name" required maxlength="60" autocomplete="name" placeholder="Nome e sobrenome">') + ui.fld('Pessoas', '<input name="qty" type="number" min="1" max="20" value="1" inputmode="numeric">') + '</div>' +
        '<button class="btn" type="submit">' + ic('check') + ' Confirmar presença</button></form>';
    const s = U.sheet('<div class="cover" style="--c1:' + c.c1 + ';--c2:' + c.c2 + '">' + (img ? '<img src="' + esc(img) + '" alt="">' : '') + '<span class="cover-ic">' + ic('calendar') + '</span><div class="cover-t">' + ui.catChip(ev.cat) + (ev.sample ? '<span class="chip ghost">Exemplo</span>' : '') + '<h2>' + esc(ev.title) + '</h2></div></div>' +
      '<ul class="facts"><li>' + ic('clock') + '<span>' + esc(when) + '</span></li>' + (ev.place ? '<li>' + ic('pin') + '<span>' + esc(ev.place) + '</span></li>' : '') + (ev.rsvp && seeRsvps ? '<li>' + ic('users') + '<span>' + total + (total === 1 ? ' pessoa confirmada' : ' pessoas confirmadas') + '</span></li>' : '') + '</ul>' +
      (ev.desc ? '<p class="desc">' + U.nl(ev.desc) + '</p>' : '') + rsvp +
      (ev.rsvp && seeRsvps ? '<div class="rsvp-list"><b>Quem confirmou</b>' + (S.rsvpList(ev.id).length ? '<ul>' + S.rsvpList(ev.id).map(r => '<li><span>' + esc(r.name) + '</span><small>' + r.qty + (r.qty > 1 ? ' pessoas' : ' pessoa') + '</small></li>').join('') + '</ul>' : '<p class="muted">Ninguém confirmou ainda.</p>') + '</div>' : '') +
      (link ? '<div class="row gap wrap mt"><a class="btn ghost" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + ic('ext') + ' Abrir link</a></div>' : '') +
      (manage ? '<div class="row gap mt"><button class="btn ghost sm" data-act="evEdit" data-id="' + esc(ev.id) + '">' + ic('edit') + ' Editar</button><button class="btn ghost danger sm" data-act="evDel" data-id="' + esc(ev.id) + '">' + ic('trash') + ' Excluir</button></div>' : ''),
      { label: ev.title, cls: 'tall', noFocus: true });
    return s;
  }
  A.evOpen = el => detail(el.dataset.id);
  A.rsvpCancel = el => { S.cancelRsvp(el.dataset.id); A.closeAll(); setTimeout(() => detail(el.dataset.id), 230); U.toast('Presença cancelada.'); };
  IASD.forms.rsvp = f => {
    const id = f.elements.id.value, name = f.elements.name.value.trim(), qty = Math.max(1, Math.min(20, parseInt(f.elements.qty.value, 10) || 1));
    if (name.length < 2) { U.toast('Escreva seu nome.', 'warn'); return; }
    S.setRsvp(id, name, qty); A.closeAll(); setTimeout(() => detail(id), 230); U.toast('Presença confirmada. Até lá!', 'ok');
  };

  /* Formulário de evento (Comunicador e ADM IAM) */
  function eventForm(ev) {
    ev = ev || {};
    const now = new Date(); now.setMinutes(0, 0, 0); now.setHours(now.getHours() + 24);
    const img = U.safeImg(ev.img);
    return '<form data-form="event" novalidate><h2 class="sh-t">' + (ev.id ? 'Editar evento' : 'Novo evento') + '</h2>' +
      '<input type="hidden" name="id" value="' + esc(ev.id || '') + '"><input type="hidden" name="img" value="' + esc(ev.img || '') + '">' +
      ui.fld('Título', '<input name="title" required maxlength="80" value="' + esc(ev.title || '') + '" placeholder="Ex.: Santa Ceia">') +
      '<div class="grid2">' + ui.fld('Categoria', '<select name="cat">' + Object.keys(CATS).map(k => '<option value="' + k + '"' + ((ev.cat || 'culto') === k ? ' selected' : '') + '>' + esc(CATS[k].label) + '</option>').join('') + '</select>') + ui.fld('Local', '<input name="place" maxlength="80" value="' + esc(ev.place || '') + '" placeholder="Ex.: Templo">') + '</div>' +
      '<div class="grid2">' + ui.fld('Começa', '<input name="start" type="datetime-local" required value="' + esc(ev.start || U.iso(now)) + '">') + ui.fld('Termina', '<input name="end" type="datetime-local" value="' + esc(ev.end || '') + '">') + '</div>' +
      ui.fld('Descrição', '<textarea name="desc" rows="3" maxlength="600" placeholder="O que vai acontecer, o que levar...">' + esc(ev.desc || '') + '</textarea>') +
      ui.fld('Link (opcional)', '<input name="link" type="url" inputmode="url" maxlength="300" value="' + esc(ev.link || '') + '" placeholder="https://...">') +
      '<div class="fld"><span class="fld-l">Imagem (opcional)</span><div class="img-pick"><div class="img-prev" id="img-prev">' + (img ? '<img src="' + esc(img) + '" alt="">' : ic('image')) + '</div><div class="col gap grow"><input name="imgUrl" type="url" inputmode="url" maxlength="300" placeholder="Endereço da imagem (https://...)" value="' + (/^https:/.test(ev.img || '') ? esc(ev.img) : '') + '"><label class="btn ghost sm file">' + ic('upload') + ' Escolher foto<input type="file" name="file" accept="image/*" data-change="evImg" hidden></label><small id="img-info">A foto é reduzida no seu aparelho antes de salvar.</small></div></div></div>' +
      '<label class="check"><input type="checkbox" name="rsvp"' + (ev.rsvp ? ' checked' : '') + '><span>Pedir confirmação de presença</span></label>' +
      '<p class="form-err" role="alert"></p>' +
      '<div class="row end gap mt"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn" type="submit">' + ic('check') + ' ' + (ev.id ? 'Salvar' : 'Criar e avisar todos') + '</button></div></form>';
  }
  IASD.eventForm = eventForm;
  A.evNew = () => U.sheet(eventForm(), { label: 'Novo evento', cls: 'tall' });
  A.evEdit = el => { const ev = S.state.events.find(e => e.id === el.dataset.id); if (!ev) return; A.closeAll(); setTimeout(() => U.sheet(eventForm(ev), { label: 'Editar evento', cls: 'tall' }), 230); };
  A.evDel = async el => {
    const ev = S.state.events.find(e => e.id === el.dataset.id); if (!ev) return;
    const ok = await U.confirm('Excluir este evento?', '"' + ev.title + '" some do app para todos.', 'Excluir', true);
    if (ok) { A.closeAll(); S.removeEvent(ev.id); U.toast('Evento excluído.'); }
  };
  A.evImg = async el => {
    const f = el.files && el.files[0], form = el.closest('form'); if (!f) return;
    const info = form.querySelector('#img-info');
    try {
      info.textContent = 'Reduzindo a foto...';
      const data = await U.compressImage(f, 960, 105);
      form.elements.img.value = data; form.elements.imgUrl.value = '';
      form.querySelector('#img-prev').innerHTML = '<img src="' + data + '" alt="">';
      info.textContent = 'Foto pronta (' + Math.round(data.length * 0.75 / 1024) + ' KB).';
    } catch (e) { info.textContent = 'Não consegui ler esta foto. Tente outra.'; }
  };
  IASD.forms.event = f => {
    const v = n => f.elements[n].value.trim(), err = m => { f.querySelector('.form-err').textContent = m; };
    if (v('title').length < 3) return err('Escreva um título com pelo menos 3 letras.');
    if (!v('start')) return err('Escolha quando o evento começa.');
    if (v('end') && v('end') <= v('start')) return err('O término precisa ser depois do início.');
    if (v('link') && !/^https:\/\//.test(v('link'))) return err('O link precisa começar com https://');
    if (v('imgUrl') && !/^https:\/\//.test(v('imgUrl'))) return err('O endereço da imagem precisa começar com https://');
    const data = { title: v('title'), cat: v('cat'), place: v('place'), start: v('start'), end: v('end'), desc: v('desc'), link: v('link'), rsvp: f.elements.rsvp.checked, img: v('imgUrl') || f.elements.img.value };
    const id = v('id'), dt = new Date(data.start), when = U.cap(U.fmt(dt, { weekday: 'long', day: 'numeric', month: 'long' })) + ' às ' + U.time(dt);
    A.closeAll();
    if (id) {
      const old = S.state.events.find(e => e.id === id);
      const moved = old && (old.start !== data.start || old.place !== data.place);
      S.updateEvent(id, data);
      if (moved) S.notify({ title: 'Evento atualizado: ' + data.title, body: when + (data.place ? ' · ' + data.place : ''), kind: 'evento', eventId: id });
      U.toast(moved ? 'Evento salvo. O aviso da mudança chega aos aparelhos em poucos minutos.' : 'Evento salvo.', 'ok');
    } else {
      const created = S.addEvent(data);
      S.notify({ title: 'Novo evento: ' + data.title, body: when + (data.place ? ' · ' + data.place : ''), kind: 'evento', eventId: created.id }).then(r => { if (r) U.toast('Evento criado. O aviso chega aos aparelhos em poucos minutos.', 'ok'); });
    }
  };
})();
