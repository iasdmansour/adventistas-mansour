/* Desbravadores: o clube, o voto e a lei, as classes e o formulário "Tenho interesse". */
(function () {
  const { U, store: S, CONFIG: C } = IASD;
  const { esc, ic } = U;
  const A = IASD.acts, ui = IASD.ui;
  const K = IASD.CONTENT.dbv;
  let sent = false;

  const ICO = {
    tent: '<path d="M5 40L24 8l19 32z"/><path d="M24 8v32M17 40l7-12 7 12"/>',
    star: '<path d="M24 5l5.5 11.5L42 18l-9 8.5 2.2 12.5L24 33l-11.2 6 2.2-12.5L6 18l12.5-1.5z"/>',
    heart: '<path d="M24 40S6 29 6 17a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z"/>',
    book: '<path d="M5 10c7-3 14-2 19 2 5-4 12-5 19-2v28c-7-3-14-2-19 2-5-4-12-5-19-2z"/><path d="M24 12v28"/>',
    flag: '<path d="M12 6v38"/><path d="M12 8h26l-6 9 6 9H12"/>',
    peak: '<path d="M3 40l15-26 8 13 5-7 14 20z"/><circle cx="36" cy="12" r="3.5"/>',
    leaf: '<path d="M8 40C8 20 20 8 42 6c0 22-12 34-30 32z"/><path d="M8 40l18-18"/>',
    bulb: '<path d="M17 34c0-5-6-7-6-14a13 13 0 0 1 26 0c0 7-6 9-6 14z"/><path d="M18 40h12M20 45h8"/>'
  };
  const svg = k => '<svg viewBox="0 0 48 48" class="ico48" aria-hidden="true">' + ICO[k] + '</svg>';
  const canEdit = () => S.isLeader() && (S.role() === 'lider_dbv' || S.role() === 'adm');

  function compass() {
    let t = '';
    for (let i = 0; i < 36; i++) { const a = i * 10 * Math.PI / 180, r1 = i % 9 === 0 ? 44 : 49, x1 = 60 + Math.sin(a) * r1, y1 = 60 - Math.cos(a) * r1, x2 = 60 + Math.sin(a) * 53, y2 = 60 - Math.cos(a) * 53; t += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>'; }
    return '<svg class="compass" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" class="c-ring"/><g class="c-ticks">' + t + '</g><g class="needle"><path d="M60 16l9 44H51z" fill="#FFA92D"/><path d="M60 104l-9-44h18z" fill="#fff"/></g><circle cx="60" cy="60" r="5" fill="#fff"/></svg>';
  }


  /* Desenvolvimento integral: três cards com foto que passam sozinhos (físico, mental, espiritual). */
  const DEV = [
    { id: 'dbv-fisico', k: 'leaf', t: 'Físico', sub: 'Com a natureza', d: 'Trilhas, acampamentos e vida ao ar livre. Cuidar do corpo e da criação de Deus.', c1: '#448D21', c2: '#1F4A10' },
    { id: 'dbv-mental', k: 'bulb', t: 'Mental', sub: 'Com atividades', d: 'Especialidades, música, jogos e desafios em grupo que exercitam a mente e a criatividade.', c1: '#E36520', c2: '#7A310A' },
    { id: 'dbv-espiritual', k: 'book', t: 'Espiritual', sub: 'Com Deus', d: 'Estudo da Bíblia, oração e momentos de adoração que aproximam cada um de Jesus.', c1: '#2F557F', c2: '#003366' }
  ];
  let devI = 0;

  function devHTML() {
    const n = DEV.length;
    const cards = DEV.map((d, i) => {
      const src = U.asset(d.id), info = U.slotInfo(d.id) || {};
      return '<article class="dev-card' + (src ? '' : ' no-photo') + '" data-i="' + i + '" data-pos="' + ((i - devI + n) % n) + '" style="--c1:' + d.c1 + ';--c2:' + d.c2 + '">' +
        (src ? '<img src="' + src + '" alt="' + esc(info.alt || d.t) + '" decoding="async" style="object-position:' + esc(info.pos || '50% 50%') + '">' : '') +
        '<div class="dev-tx"><span class="dev-ic">' + svg(d.k) + '</span><h3>' + esc(d.t) + '</h3><b>' + esc(d.sub) + '</b><p>' + esc(d.d) + '</p></div></article>';
    }).join('');
    const bars = DEV.map((d, i) => '<i class="' + (i < devI ? 'done' : i === devI ? 'on' : '') + '"></i>').join('');
    const tabs = DEV.map((d, i) => '<button type="button" class="chip pick' + (i === devI ? ' on' : '') + '" role="tab" aria-selected="' + (i === devI) + '" data-act="devGo" data-i="' + i + '">' + esc(d.t) + '</button>').join('');
    return '<section class="blk dev"><h2 class="sec">Desenvolvimento integral</h2>' +
      '<p class="lead">Como Jesus, que crescia em estatura, sabedoria e graça (Lucas 2:52), o desbravador se desenvolve por inteiro.</p>' +
      '<div class="dev-stage" role="group" aria-roledescription="carrossel" aria-label="Físico, mental e espiritual">' +
      '<div class="dev-bars" aria-hidden="true">' + bars + '</div><div class="dev-cards">' + cards + '</div></div>' +
      '<div class="dev-tabs" role="tablist" aria-label="Escolher área">' + tabs + '</div></section>';
  }

  function devSet(root, i) {
    const n = DEV.length; devI = (i + n) % n;
    root.querySelectorAll('.dev-card').forEach(c => { c.dataset.pos = (+c.dataset.i - devI + n) % n; c.setAttribute('aria-hidden', c.dataset.pos === '0' ? 'false' : 'true'); });
    root.querySelectorAll('.dev-bars i').forEach((b, k) => { b.classList.remove('on', 'done'); if (k < devI) b.classList.add('done'); });
    const cur = root.querySelector('.dev-bars i:nth-child(' + (devI + 1) + ')'); if (cur) { void cur.offsetWidth; cur.classList.add('on'); }
    root.querySelectorAll('.dev-tabs .chip').forEach((t, k) => { t.classList.toggle('on', k === devI); t.setAttribute('aria-selected', k === devI); });
  }

  function devMount(el) {
    const sec = el.querySelector('.dev'); if (!sec) return;
    const stage = sec.querySelector('.dev-stage');
    devSet(sec, devI);
    stage.addEventListener('animationend', e => { if (e.target.matches('.dev-bars i.on')) devSet(sec, devI + 1); });
    let x0 = 0, y0 = 0, t0 = 0;
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); stage.classList.add('hold'); });
    const end = e => {
      stage.classList.remove('hold');
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) devSet(sec, devI + (dx < 0 ? 1 : -1));
      else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - t0 < 300) devSet(sec, devI + 1);
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', () => stage.classList.remove('hold'));
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(en => stage.classList.toggle('off', !en.isIntersecting)), { threshold: 0.35 }).observe(stage);
  }

  function formHTML() {
    if (sent) return '<section class="card sent rv" id="dbv-form"><div class="sent-ic">' + ic('check') + '</div><h2>Recebemos o seu pedido</h2><p>A liderança dos Desbravadores vai entrar em contato pelo WhatsApp informado. Que bom ter você por perto.</p><button class="btn ghost" data-act="dbvAgain">Enviar outro pedido</button></section>';
    return '<section class="card rv" id="dbv-form"><h2>Tenho interesse</h2><p class="muted">Conte um pouco e a liderança fala com você.</p>' +
      '<form data-form="interest" data-type="dbv" novalidate>' +
      '<div class="seg two" role="radiogroup" aria-label="Quem quer participar">' +
      '<label class="on"><input type="radio" name="type" value="dbv" checked data-change="intType"><span>Quero entrar no clube</span></label>' +
      '<label><input type="radio" name="type" value="staff" data-change="intType"><span>Quero servir como staff</span></label></div>' +
      ui.fld('<span class="only-dbv">Nome do desbravador</span><span class="only-staff">Seu nome</span>', '<input name="name" required maxlength="60" autocomplete="name" placeholder="Nome e sobrenome">') +
      '<div class="only-dbv">' + ui.fld('Data de nascimento', '<input name="birth" type="date" data-change="intBirth">', '<span id="age-hint">O clube é para quem tem de 10 a 15 anos.</span>') +
      ui.fld('Nome do responsável', '<input name="guardian" maxlength="60" autocomplete="name" placeholder="Pai, mãe ou responsável">') + '</div>' +
      ui.fld('WhatsApp para contato', '<input name="phone" type="tel" inputmode="tel" data-mask="phone" required autocomplete="tel" placeholder="(34) 99999-9999">') +
      ui.fld('E-mail (opcional)', '<input name="email" type="email" inputmode="email" maxlength="80" autocomplete="email" placeholder="nome@email.com">') +
      ui.fld('Mensagem (opcional)', '<textarea name="msg" rows="3" maxlength="300" placeholder="Quer contar algo ou tirar uma dúvida?"></textarea>') +
      '<label class="check"><input type="checkbox" name="consent"><span>Concordo em compartilhar estes dados com a liderança dos Desbravadores. <button type="button" class="linkish" data-act="dbvPrivacy">Ler o aviso de privacidade</button></span></label>' +
      '<p class="form-err" role="alert"></p><button class="btn lg" type="submit">' + ic('send') + ' Enviar pedido</button></form></section>';
  }

  IASD.views.desbravadores = {
    html() {
      const cl = S.state.club, edit = canEdit();
      const emblem = U.asset('dbv-emblema'), capa = U.asset('dbv-capa');
      return '<div class="page dbv">' +
        '<section class="hero hero-dbv' + (capa ? ' has-photo' : '') + '"' + (capa ? ' style="--photo:url(' + capa + ')"' : '') + '>' + IASD.ui.grade() + (emblem ? '<img class="dbv-emblem" src="' + emblem + '" alt="Emblema do clube de Desbravadores">' : compass()) +
        '<p class="eyebrow">Clube de Desbravadores</p><h1>' + esc(K.motto) + '</h1><p class="hero-sub">Meninos e meninas de 10 a 15 anos, aprendendo a servir, a viver ao ar livre e a conhecer Jesus.</p>' +
        '<a class="btn light" href="#dbv-form" data-act="dbvGo">' + ic('send') + ' Tenho interesse</a></section>' +

        '<div class="facts3 rv"><div><b>10 a 15</b><span>anos de idade</span></div><div><b>1950</b><span>no Brasil desde</span></div><div><b>6</b><span>classes regulares</span></div></div>' +

        '<section class="blk"><h2 class="sec">O que fazemos</h2><div class="acts">' + K.acts.map(a => '<article class="act rv">' + svg(a.k) + '<h3>' + esc(a.t) + '</h3><p>' + esc(a.d) + '</p></article>').join('') + '</div></section>' +

        '<section class="blk"><h2 class="sec">As classes</h2><p class="lead">Cada idade tem uma classe, e a cada ano o desbravador avança um passo.</p>' +
        '<ol class="trail">' + K.classes.map((c, i) => '<li class="rv" style="--i:' + i + '"><span class="tr-age">' + c.age + '<small>anos</small></span><b>' + esc(c.t) + '</b></li>').join('') + '</ol></section>' +

        '<section class="blk"><h2 class="sec">O Voto</h2><div class="voto">' + K.voto.map(v => '<div class="rv"><span class="v-i">' + ic(v.i) + '</span><b>' + esc(v.t) + '</b><p>' + esc(v.d) + '</p></div>').join('') + '</div>' +
        '<h2 class="sec">A Lei</h2><p class="lead">A Lei do Desbravador tem oito compromissos para o dia a dia.</p><ol class="lei">' + K.lei.map((l, i) => '<li class="rv" style="--i:' + i + '"><span>' + (i + 1) + '</span>' + esc(l) + '</li>').join('') + '</ol>' +
        '<p class="fine">Resumo para o app. O texto oficial do Voto e da Lei está no manual do Desbravador.</p></section>' +

        '<section class="blk"><div class="card rv club"><div class="card-h"><h2>Nosso clube</h2>' + (cl.sample ? '<span class="chip ghost">A preencher</span>' : '') + '</div>' +
        '<dl class="dl"><div><dt>Nome</dt><dd>' + esc(cl.name || 'Clube de Desbravadores') + '</dd></div><div><dt>Diretor(a)</dt><dd>' + esc(cl.director || 'A definir') + '</dd></div><div><dt>Reuniões</dt><dd>' + esc(cl.meetings || 'Dia e horário a definir pela diretoria') + '</dd></div></dl>' +
        '<div class="row gap wrap">' + (cl.whatsapp ? '<a class="btn sm" href="' + esc(U.wa(cl.whatsapp, 'Olá! Vim pelo app e quero saber sobre os Desbravadores.')) + '" target="_blank" rel="noopener noreferrer">' + ic('chat') + ' Falar no WhatsApp</a>' : '') + (edit ? '<button class="btn ghost sm" data-act="clubEdit">' + ic('edit') + ' Editar informações</button>' : '') + '</div></div></section>' +

        devHTML() +

        formHTML() + '</div>';
    },
    mount(el) { U.reveal(el); devMount(el); }
  };

  A.devGo = el => { const sec = el.closest('.dev'); if (sec) devSet(sec, +el.dataset.i); };

  A.dbvGo = (el, e) => { e.preventDefault(); const t = document.getElementById('dbv-form'); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
  A.dbvAgain = () => { sent = false; IASD.app.render(); };
  A.dbvPrivacy = () => U.sheet('<h2 class="sh-t">Aviso de privacidade</h2><p>' + esc(IASD.CONTENT.privacy) + '</p><div class="row end mt"><button class="btn" data-close>Entendi</button></div>', { label: 'Aviso de privacidade' });

  A.intType = el => {
    const f = el.closest('form'); f.dataset.type = el.value;
    f.querySelectorAll('.seg.two label').forEach(l => l.classList.toggle('on', l.contains(el) ? true : false));
  };
  A.intBirth = el => {
    const h = document.getElementById('age-hint'); if (!h || !el.value) return;
    const a = U.age(el.value);
    h.textContent = a < 0 ? 'Confira a data.' : (a >= 10 && a <= 15 ? 'Tem ' + a + ' anos. Está na idade do clube.' : 'Tem ' + a + ' anos. O clube é para 10 a 15, mas você pode enviar e a liderança conversa com você.');
  };

  IASD.forms.interest = f => {
    const v = n => (f.elements[n] ? f.elements[n].value.trim() : ''), err = m => { f.querySelector('.form-err').textContent = m; };
    const type = v('type') || 'dbv';
    if (v('name').length < 2) return err('Escreva o nome.');
    if (type === 'dbv') {
      if (!v('birth')) return err('Informe a data de nascimento.');
      const a = U.age(v('birth')); if (a < 0 || a > 40) return err('Confira a data de nascimento.');
      if (v('guardian').length < 2) return err('Escreva o nome do responsável.');
    }
    if (U.digits(v('phone')).length < 10) return err('Informe o WhatsApp com DDD.');
    if (v('email') && !/^\S+@\S+\.\S+$/.test(v('email'))) return err('Confira o e-mail.');
    if (!f.elements.consent.checked) return err('Marque a caixa para concordar com o uso dos dados.');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    S.addRequest({ type, name: v('name'), birth: type === 'dbv' ? v('birth') : '', guardian: type === 'dbv' ? v('guardian') : '', phone: U.digits(v('phone')), email: v('email'), msg: v('msg') });
    sent = true; IASD.app.render();
  };

  /* Edição do clube (Líder Desbravadores e ADM IAM) */
  A.clubEdit = () => {
    const c = S.state.club;
    U.sheet('<form data-form="club" novalidate><h2 class="sh-t">Informações do clube</h2>' +
      ui.fld('Nome do clube', '<input name="name" maxlength="60" value="' + esc(c.name || '') + '">') +
      ui.fld('Diretor(a)', '<input name="director" maxlength="60" value="' + esc(c.director || '') + '">') +
      ui.fld('Dia e horário das reuniões', '<input name="meetings" maxlength="80" value="' + esc(c.meetings || '') + '" placeholder="Ex.: domingos, das 15h às 17h">') +
      ui.fld('WhatsApp do clube', '<input name="whatsapp" type="tel" inputmode="tel" data-mask="phone" value="' + esc(U.maskPhone(c.whatsapp || '')) + '" placeholder="(34) 99999-9999">') +
      '<p class="form-err" role="alert"></p><div class="row end gap mt"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn" type="submit">' + ic('check') + ' Salvar</button></div></form>', { label: 'Informações do clube' });
  };
  IASD.forms.club = f => {
    const v = n => f.elements[n].value.trim();
    if (v('whatsapp') && U.digits(v('whatsapp')).length < 10) { f.querySelector('.form-err').textContent = 'Confira o WhatsApp com DDD.'; return; }
    A.closeAll(); S.setClub({ name: v('name'), director: v('director'), meetings: v('meetings'), whatsapp: U.digits(v('whatsapp')) }); U.toast('Informações do clube salvas.', 'ok');
  };
})();
