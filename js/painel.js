/* Painel dos líderes: ADM IAM, Comunicador e Líder Desbravadores. */
(function () {
  const { U, store: S, ROLES, CONFIG: C } = IASD;
  const { esc, ic } = U;
  const A = IASD.acts, ui = IASD.ui;
  const DOW = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const STATUS = { nova: 'Nova', contatada: 'Contatada', matriculada: 'Matriculada', descartada: 'Descartada' };
  const TABS = {
    adm: [['resumo', 'Resumo'], ['usuarios', 'Usuários'], ['eventos', 'Eventos'], ['avisos', 'Avisos'], ['cultos', 'Cultos'], ['solic', 'Solicitações'], ['clube', 'Clube']],
    comunicador: [['eventos', 'Eventos'], ['avisos', 'Avisos'], ['cultos', 'Cultos']],
    lider_dbv: [['solic', 'Solicitações'], ['clube', 'Clube']]
  };
  let tab = null, rf = 'todas';

  const tile = (n, l, ico) => '<div class="tile-n rv"><span>' + ic(ico) + '</span><b>' + n + '</b><small>' + esc(l) + '</small></div>';

  function resumo() {
    const st = S.state;
    return '<div class="tiles">' + tile(S.upcoming().length, 'eventos futuros', 'calendar') + tile(st.requests.filter(r => r.status === 'nova').length, 'solicitações novas', 'compass') + tile(st.leaders.filter(l => l.active).length + st.adms.length, 'líderes e ADMs ativos', 'users') + tile(st.notifs.filter(n => n.kind === 'aviso').length, 'avisos enviados', 'megaphone') + '</div>' +
      '<h3 class="sub">Atalhos</h3><div class="col gap"><button class="btn" data-act="evNew">' + ic('plus') + ' Novo evento</button><button class="btn ghost" data-act="ldNew">' + ic('users') + ' Cadastrar líder</button><button class="btn ghost" data-act="pnTab" data-v="avisos">' + ic('megaphone') + ' Enviar aviso</button></div>';
  }

  function usuarios() {
    const st = S.state;
    return '<div class="row between"><h3 class="sub nomar">Líderes cadastrados</h3><button class="btn sm" data-act="ldNew">' + ic('plus') + ' Cadastrar</button></div>' +
      '<p class="muted">O líder entra com a conta Google cadastrada aqui. Sem cadastro, não entra.</p>' +
      (st.leaders.length ? '<ul class="people">' + st.leaders.map(l => '<li class="' + (l.active ? '' : 'off') + '"><span class="av">' + esc(l.name.charAt(0)) + '</span><div class="p-t"><b>' + esc(l.name) + '</b><small>' + esc(l.email) + '</small><span class="p-r">' + l.roles.map(r => '<span class="role-pill">' + esc(ROLES[r].label) + '</span>').join('') + (l.active ? '' : '<span class="chip ghost">Desativado</span>') + '</span></div>' +
        '<div class="p-a"><button class="icon-btn" data-act="ldEdit" data-e="' + esc(l.email) + '" aria-label="Editar ' + esc(l.name) + '">' + ic('edit') + '</button><button class="icon-btn danger" data-act="ldDel" data-e="' + esc(l.email) + '" aria-label="Remover ' + esc(l.name) + '">' + ic('trash') + '</button></div></li>').join('') + '</ul>' : ui.empty('users', 'Nenhum líder cadastrado', 'Cadastre o Gmail de quem vai ajudar.')) +
      '<h3 class="sub">ADM IAM</h3><p class="muted">ADM IAM é adicionado, alterado e removido só pelo Firebase, não por aqui.</p><ul class="people">' +
      st.adms.map(a => '<li><span class="av">' + esc(a.name.charAt(0)) + '</span><div class="p-t"><b>' + esc(a.name) + '</b><small>' + esc(a.email) + '</small><span class="p-r"><span class="role-pill">ADM IAM</span><span class="chip ghost">Firebase</span></span></div></li>').join('') + '</ul>';
  }

  function eventos(role) {
    const mine = S.sortedEvents().filter(e => role === 'adm' || e.by === S.state.session.email);
    return '<div class="row between"><h3 class="sub nomar">' + (role === 'adm' ? 'Todos os eventos' : 'Meus eventos') + '</h3><button class="btn sm" data-act="evNew">' + ic('plus') + ' Novo evento</button></div>' +
      '<p class="muted">Ao criar um evento, todos os aparelhos recebem a notificação.' + (role === 'adm' ? '' : ' Você edita só os eventos que criou. O ADM IAM edita todos.') + '</p>' +
      (mine.length ? '<div class="ev-list">' + mine.map(ui.eventRow).join('') + '</div>' : ui.empty('calendar', 'Você ainda não criou eventos', 'Toque em Novo evento para começar.'));
  }

  function avisos() {
    const sent = S.state.notifs.filter(n => n.kind === 'aviso' || n.kind === 'evento').slice(0, 8);
    return '<form class="card" data-form="aviso" novalidate><h3 class="sub nomar">Enviar aviso a todos</h3>' +
      ui.fld('Título', '<input name="title" maxlength="60" required placeholder="Ex.: Culto de hoje às 19h30">') +
      ui.fld('Mensagem', '<textarea name="body" rows="3" maxlength="140" required placeholder="Texto curto, até 140 letras."></textarea>') +
      '<p class="form-err" role="alert"></p><button class="btn" type="submit">' + ic('send') + ' Enviar notificação</button></form>' +
      '<h3 class="sub">Últimos envios</h3>' + (sent.length ? '<ul class="notifs">' + sent.map(n => '<li><span class="n-ic">' + ic(ui.notifIcon(n.kind)) + '</span><span class="n-tx"><b>' + esc(n.title) + '</b><span>' + esc(n.body) + '</span><small>' + esc(U.cap(U.relDay(new Date(n.ts)))) + ', ' + U.time(new Date(n.ts)) + '</small></span><button type="button" class="icon-btn danger" style="margin-left:auto;flex:none" data-act="avisoDel" data-id="' + esc(n.id) + '" aria-label="Apagar este aviso">' + ic('trash') + '</button></li>').join('') + '</ul>' : '<p class="muted">Nenhum envio ainda.</p>');
  }

  const schRow = it => '<div class="sch-row"><select name="day" aria-label="Dia">' + DOW.map((d, i) => '<option value="' + i + '"' + (it.day === i ? ' selected' : '') + '>' + d + '</option>').join('') + '</select><input name="time" type="time" required value="' + esc(it.time) + '" aria-label="Hora"><input name="title" maxlength="40" required value="' + esc(it.title) + '" aria-label="Nome" placeholder="Nome"><button type="button" class="icon-btn danger" data-act="schDel" aria-label="Remover horário">' + ic('x') + '</button></div>';
  function cultos() {
    return '<form class="card" data-form="schedule" novalidate><h3 class="sub nomar">Programação semanal</h3><p class="muted">Aparece na capa do app. Cadastre os cultos e reuniões da semana, por exemplo: sábado, 09:00, Escola Sabatina.</p><div id="sch-rows">' + S.state.schedule.map(schRow).join('') + '</div>' +
      '<button type="button" class="btn ghost sm" data-act="schAdd">' + ic('plus') + ' Adicionar horário</button><p class="form-err" role="alert"></p><button class="btn" type="submit">' + ic('check') + ' Salvar programação</button></form>';
  }

  function solic() {
    const all = S.state.requests, list = all.filter(r => rf === 'todas' || r.status === rf);
    const items = [{ id: 'todas', label: 'Todas (' + all.length + ')' }].concat(Object.keys(STATUS).map(k => ({ id: k, label: STATUS[k] + ' (' + all.filter(r => r.status === k).length + ')' })));
    return '<div class="row between"><h3 class="sub nomar">Quem tem interesse</h3><button class="btn ghost sm" data-act="reqExport">' + ic(C.demo ? 'copy' : 'download') + ' ' + (C.demo ? 'Copiar tabela' : 'Baixar planilha') + '</button></div>' +
      ui.chips(items, rf, 'reqFilter') +
      (list.length ? list.map(reqCard).join('') : ui.empty('compass', 'Nenhum pedido aqui', 'Quando alguém preencher "Tenho interesse", aparece nesta lista.')) +
      '<p class="fine">Por privacidade, os pedidos são apagados depois de ' + Math.round(C.retentionDays / 30) + ' meses.</p>';
  }
  function reqCard(r) {
    const age = r.birth ? U.age(r.birth) : null, left = Math.ceil((new Date(r.created).getTime() + C.retentionDays * 864e5 - Date.now()) / 864e5);
    const msg = 'Olá, ' + (r.guardian || r.name).split(' ')[0] + '! Aqui é da liderança dos Desbravadores da igreja do Mansour. Recebemos o seu pedido pelo app.';
    return '<article class="req"><header><b>' + esc(r.name) + '</b><span class="chip ghost">' + (r.type === 'staff' ? 'Staff' : (age != null ? age + ' anos' : 'Desbravador')) + '</span><span class="chip st-' + esc(r.status) + '">' + esc(STATUS[r.status]) + '</span>' + (r.sample ? '<span class="chip ghost">Exemplo</span>' : '') + '</header>' +
      '<ul class="req-i">' + (r.guardian ? '<li>' + ic('user') + '<span>Responsável: ' + esc(r.guardian) + '</span></li>' : '') + '<li>' + ic('phone') + '<span>' + esc(U.maskPhone(r.phone)) + '</span></li>' + (r.email ? '<li>' + ic('link') + '<span>' + esc(r.email) + '</span></li>' : '') + '<li>' + ic('clock') + '<span>Recebido ' + esc(U.relDay(new Date(r.created))) + ', ' + U.time(new Date(r.created)) + (left > 0 ? ' · apaga em ' + left + ' dias' : ' · prazo vencido, exclua') + '</span></li></ul>' +
      (r.msg ? '<p class="req-m">' + U.nl(r.msg) + '</p>' : '') + (r.notes ? '<p class="req-n">' + ic('edit') + '<span>' + U.nl(r.notes) + '</span></p>' : '') +
      '<div class="req-a"><a class="btn sm" href="' + esc(U.wa(r.phone, msg)) + '" target="_blank" rel="noopener noreferrer">' + ic('chat') + ' WhatsApp</a>' +
      '<select data-change="reqStatus" data-id="' + esc(r.id) + '" aria-label="Situação do pedido de ' + esc(r.name) + '">' + Object.keys(STATUS).map(k => '<option value="' + k + '"' + (r.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>').join('') + '</select>' +
      '<button class="icon-btn" data-act="reqNote" data-id="' + esc(r.id) + '" aria-label="Anotações">' + ic('edit') + '</button><button class="icon-btn danger" data-act="reqDel" data-id="' + esc(r.id) + '" aria-label="Excluir pedido">' + ic('trash') + '</button></div></article>';
  }

  function clube() {
    const c = S.state.club;
    return '<div class="card"><h3 class="sub nomar">Informações do clube</h3><dl class="dl"><div><dt>Nome</dt><dd>' + esc(c.name || 'Clube de Desbravadores') + '</dd></div><div><dt>Diretor(a)</dt><dd>' + esc(c.director || 'A definir') + '</dd></div><div><dt>Reuniões</dt><dd>' + esc(c.meetings || 'A definir') + '</dd></div><div><dt>WhatsApp</dt><dd>' + esc(c.whatsapp ? U.maskPhone(c.whatsapp) : 'Não informado') + '</dd></div></dl>' +
      '<div class="row gap wrap"><button class="btn" data-act="clubEdit">' + ic('edit') + ' Editar</button><a class="btn ghost" href="#desbravadores">' + ic('compass') + ' Ver a aba Desbravadores</a></div></div>';
  }

  IASD.views.painel = {
    html() {
      const role = S.role(); if (!role) return '<div class="page"></div>';
      const list = TABS[role];
      if (!list.some(t => t[0] === tab)) tab = list[0][0];
      const body = { resumo, usuarios, eventos: () => eventos(role), avisos, cultos, solic, clube }[tab]();
      return '<div class="page panel"><div class="who"><span class="who-i">' + ic(ROLES[role].icon) + '</span><div><b>' + esc(ROLES[role].label) + '</b><small>' + esc(ROLES[role].desc) + '</small></div></div>' +
        '<div class="subtabs" role="tablist">' + list.map(t => '<button role="tab" aria-selected="' + (t[0] === tab) + '" class="' + (t[0] === tab ? 'on' : '') + '" data-act="pnTab" data-v="' + t[0] + '">' + esc(t[1]) + '</button>').join('') + '</div>' + body + '</div>';
    },
    mount(el) { U.reveal(el); }
  };
  A.pnTab = el => { tab = el.dataset.v; IASD.app.render(); };

  /* Usuários */
  const leaderForm = l => '<form data-form="leader" novalidate><h2 class="sh-t">' + (l ? 'Editar líder' : 'Cadastrar líder') + '</h2>' +
    ui.fld('Nome', '<input name="name" required maxlength="60" value="' + esc(l ? l.name : '') + '" placeholder="Nome e sobrenome">') +
    ui.fld('Conta Google (e-mail)', '<input name="email" type="email" inputmode="email" required maxlength="80" value="' + esc(l ? l.email : '') + '" ' + (l ? 'readonly' : '') + ' placeholder="nome@gmail.com">', 'A pessoa entra com esta conta Google.') +
    '<fieldset class="roles"><legend class="fld-l">Perfis</legend>' + ['comunicador', 'lider_dbv'].map(r => '<label class="check"><input type="checkbox" name="role" value="' + r + '"' + (l && l.roles.indexOf(r) >= 0 ? ' checked' : '') + '><span><b>' + esc(ROLES[r].label) + '</b><small>' + esc(ROLES[r].desc) + '</small></span></label>').join('') + '</fieldset>' +
    (l ? '<label class="check"><input type="checkbox" name="active"' + (l.active ? ' checked' : '') + '><span><b>Acesso ativo</b><small>Desmarque para impedir a entrada sem apagar o cadastro.</small></span></label>' : '') +
    '<p class="form-err" role="alert"></p><div class="row end gap mt"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn" type="submit">' + ic('check') + ' Salvar</button></div></form>';
  A.ldNew = () => { A.closeAll(); setTimeout(() => U.sheet(leaderForm(null), { label: 'Cadastrar líder' }), 230); };
  A.ldEdit = el => { const l = S.state.leaders.find(x => x.email === el.dataset.e); if (l) U.sheet(leaderForm(l), { label: 'Editar líder' }); };
  A.ldDel = async el => {
    const l = S.state.leaders.find(x => x.email === el.dataset.e); if (!l) return;
    if (await U.confirm('Remover ' + l.name + '?', 'A pessoa não consegue mais entrar como líder.', 'Remover', true)) { S.removeLeader(l.email); U.toast('Líder removido.'); }
  };
  IASD.forms.leader = f => {
    const v = n => f.elements[n].value.trim(), err = m => { f.querySelector('.form-err').textContent = m; };
    const roles = Array.from(f.querySelectorAll('[name=role]:checked')).map(x => x.value), email = v('email').toLowerCase(), editing = f.elements.email.readOnly;
    if (v('name').length < 2) return err('Escreva o nome.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return err('Escreva um e-mail válido.');
    if (!roles.length) return err('Escolha pelo menos um perfil.');
    if (!editing && (S.state.leaders.some(l => l.email === email) || S.state.adms.some(a => a.email === email))) return err('Este e-mail já está cadastrado.');
    A.closeAll();
    if (editing) S.updateLeader(email, { name: v('name'), roles, active: f.elements.active.checked }); else S.addLeader({ email, name: v('name'), roles, active: true });
    U.toast(editing ? 'Cadastro atualizado.' : 'Líder cadastrado. Já pode entrar com o Google.', 'ok');
  };

  /* Avisos */
  IASD.forms.aviso = f => {
    const t = f.elements.title.value.trim(), b = f.elements.body.value.trim();
    if (t.length < 3 || b.length < 3) { f.querySelector('.form-err').textContent = 'Escreva o título e a mensagem.'; return; }
    S.notify({ title: t, body: b, kind: 'aviso' }).then(r => { if (r) { f.reset(); U.toast('Aviso na fila. Chega aos aparelhos em poucos minutos.', 'ok'); } });
  };

  /* Cultos */
  A.schAdd = el => { const box = el.closest('form').querySelector('#sch-rows'); if (box.children.length >= 14) { U.toast('O limite é de 14 horários.', 'warn'); return; } box.insertAdjacentHTML('beforeend', schRow({ day: 6, time: '19:00', title: '' })); const last = box.lastElementChild.querySelector('input[name=title]'); if (last) last.focus(); };
  A.schDel = el => el.closest('.sch-row').remove();
  IASD.forms.schedule = f => {
    const rows = Array.from(f.querySelectorAll('.sch-row')).map(r => ({ id: U.uid(), day: parseInt(r.querySelector('[name=day]').value, 10), time: r.querySelector('[name=time]').value, title: r.querySelector('[name=title]').value.trim() }));
    if (!rows.length) { f.querySelector('.form-err').textContent = 'Deixe pelo menos um horário.'; return; }
    if (rows.some(r => !r.time || r.title.length < 2)) { f.querySelector('.form-err').textContent = 'Preencha a hora e o nome de todos os horários.'; return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    S.setSchedule(rows); U.toast('Programação salva. Já aparece na capa.', 'ok');
  };

  /* Solicitações */
  A.reqFilter = el => { rf = el.dataset.v; IASD.app.render(); };
  A.reqStatus = el => { S.updateRequest(el.dataset.id, { status: el.value }); U.toast('Situação atualizada.'); };
  A.reqNote = el => {
    const r = S.state.requests.find(x => x.id === el.dataset.id); if (!r) return;
    const s = U.sheet('<h2 class="sh-t">Anotações sobre ' + esc(r.name) + '</h2><textarea id="note" rows="5" maxlength="400" placeholder="Ex.: ligou em 10/12, vem na próxima reunião.">' + esc(r.notes || '') + '</textarea><div class="row end gap mt"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="note-ok">' + ic('check') + ' Salvar</button></div>', { label: 'Anotações' });
    s.$('#note-ok').onclick = () => { S.updateRequest(r.id, { notes: s.$('#note').value.trim() }); s.close(); U.toast('Anotação salva.', 'ok'); };
  };
  A.avisoDel = async el => {
    const n = S.state.notifs.find(x => x.id === el.dataset.id); if (!n) return;
    if (await U.confirm('Apagar este aviso?', '"' + n.title + '" some da lista de notificações de todo mundo. Quem já recebeu no celular continua vendo a notificação que chegou.', 'Apagar', true)) { S.removeNotice(n.id); U.toast('Aviso apagado.'); }
  };
  A.reqDel = async el => {
    const r = S.state.requests.find(x => x.id === el.dataset.id); if (!r) return;
    if (await U.confirm('Excluir este pedido?', 'Os dados de ' + r.name + ' são apagados de vez.', 'Excluir', true)) { S.removeRequest(r.id); U.toast('Pedido excluído.'); }
  };
  A.reqExport = async () => {
    const rows = [['Tipo', 'Nome', 'Idade', 'Nascimento', 'Responsável', 'WhatsApp', 'E-mail', 'Mensagem', 'Situação', 'Anotações', 'Recebido em']].concat(S.state.requests.map(r => [r.type === 'staff' ? 'Staff' : 'Desbravador', r.name, r.birth ? U.age(r.birth) : '', r.birth, r.guardian, U.maskPhone(r.phone), r.email, r.msg, STATUS[r.status], r.notes, r.created.replace('T', ' ')]));
    const csv = U.csv(rows);
    if (C.demo) { U.toast((await U.copy(csv)) ? 'Tabela copiada. Cole em uma planilha.' : 'Não consegui copiar.', 'ok'); } else U.download('desbravadores-interessados.csv', '﻿' + csv, 'text/csv');
  };
})();
