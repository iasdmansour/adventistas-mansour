/* Escolha entre membro e líder, e login do líder (conta Google cadastrada pelo ADM IAM). */
(function () {
  const { U, store: S, ROLES, CONFIG: C } = IASD;
  const { esc, ic } = U;
  const A = IASD.acts;

  IASD.welcome = {
    html() {
      const desk = IASD.app.device().formFactor === 'desktop' && !C.desktopMembers;
      return '<section class="screen welcome">' +
        IASD.ui.grade('wl-bg') +
        '<div class="wl-top">' + U.mono('assinatura', 'wl-sig anim', C.churchName + ', ' + C.neighborhood) + '<h1 class="sr">' + esc(C.appName) + '</h1><p class="wl-sub">' + esc(C.city) + ', Minas Gerais</p></div>' +
        '<div class="wl-actions">' +
        '<button class="btn lg light" data-act="pickMember"' + (desk ? ' disabled' : '') + '>' + ic('user') + ' Entrar como membro</button>' +
        '<button class="btn lg line-light" data-act="pickLeader">' + ic('shield') + ' Entrar como líder</button>' +
        '<p class="fine on-dark">' + (desk ? 'Membros usam o app no celular. Líderes podem entrar por aqui.' : 'Membro entra sem cadastro. Líder entra com a conta Google que o ADM IAM cadastrou.') + '</p></div></section>';
    },
    boot() {
      return '<section class="screen welcome boot">' + IASD.ui.grade('wl-bg') + '<div class="wl-top">' + U.mono('assinatura', 'wl-sig anim', C.churchName + ', ' + C.neighborhood) + '<p class="wl-sub">Abrindo...</p></div><div></div></section>';
    },
    setup() {
      return '<section class="screen welcome">' + IASD.ui.grade('wl-bg') + '<div class="wl-top">' + U.mark('wl-mark') + '<h1>Falta configurar</h1><p class="wl-sub">As chaves do Firebase ainda não foram coladas em <b>js/firebase-config.js</b>. Siga o passo a passo do arquivo LEIA-ME e publique de novo.</p></div><div></div></section>';
    },
    desktopMember() {
      return '<section class="screen welcome">' + IASD.ui.grade('wl-bg') + '<div class="wl-top">' + U.mark('wl-mark') + '<h1>Abra no celular</h1><p class="wl-sub">O modo membro funciona no celular, com o app instalado.</p></div>' +
        '<div class="wl-actions"><button class="btn lg light" data-act="backWelcome">Voltar</button></div></section>';
    }
  };

  A.pickMember = () => { S.setMode('member'); location.hash = 'inicio'; IASD.app.render(); };
  A.backWelcome = () => { S.setMode(null); };

  const demoAccounts = [
    { e: 'exemplo.adm@gmail.com', n: 'ADM IAM (exemplo)' },
    { e: 'exemplo.comunicador@gmail.com', n: 'Comunicador (exemplo)' },
    { e: 'exemplo.desbravadores@gmail.com', n: 'Líder Desbravadores (exemplo)' },
    { e: 'exemplo.dois.perfis@gmail.com', n: 'Comunicador e Líder Desbravadores (exemplo)' },
    { e: 'visitante.exemplo@gmail.com', n: 'Conta sem cadastro (exemplo)' }
  ];

  A.pickLeader = () => {
    if (S.state.session) { S.setMode('leader'); location.hash = 'inicio'; IASD.app.render(); return; }
    openLogin();
  };

  function openLogin(notFound) {
    const s = U.sheet('<h2 class="sh-t">Entrar como líder</h2>' +
      '<p class="muted">Use a conta Google que o ADM IAM cadastrou para você.</p>' +
      (notFound ? '<div class="alert">' + ic('alert') + '<div><b>' + (typeof notFound === 'string' ? esc(notFound) + ' não está cadastrada.' : 'Esta conta não está cadastrada.') + '</b><span>Peça ao ADM IAM para cadastrar exatamente este Gmail e tente de novo.</span></div></div>' : '') +
      (C.demo
        ? '<p class="fine">Escolha uma conta de exemplo, como na tela de contas do Google:</p><div class="accts">' + demoAccounts.map(a => '<button class="acct" data-pick="' + esc(a.e) + '"><span class="av">' + esc(a.n.charAt(0)) + '</span><span><b>' + esc(a.n) + '</b><small>' + esc(a.e) + '</small></span></button>').join('') + '</div>'
        : '<button class="btn lg google" id="g-go"><span class="gl">G</span> Continuar com o Google</button>'),
      { label: 'Entrar como líder' });
    s.$$('[data-pick]').forEach(b => b.onclick = () => finishLogin(s, S.findAccount(b.dataset.pick), b.dataset.pick));
    const go = s.$('#g-go');
    if (go) go.onclick = async () => {
      const html = go.innerHTML; go.disabled = true; go.textContent = 'Abrindo o Google...';
      try {
        const r = await IASD.auth.signIn();
        if (r.redirect) return;                                   // o Google leva e traz de volta; o app recarrega
        if (r.cancelled) { go.disabled = false; go.innerHTML = html; return; }
        finishLogin(s, r.acc, r.email);
      } catch (e) {
        go.disabled = false; go.innerHTML = html;
        U.toast('Não consegui entrar com o Google' + (e && e.code ? ' (' + e.code + ')' : '') + '.', 'warn');
      }
    };
  }

  function finishLogin(s, acc, email) {
    s.close();
    if (!acc) { setTimeout(() => openLogin(email || true), 230); return; }
    if (acc.roles.length > 1) { setTimeout(() => openRolePicker(acc), 230); return; }
    S.login(acc, acc.roles[0]);
    location.hash = 'inicio';
    IASD.app.render();
    U.toast('Bem-vindo(a), ' + acc.name.split(' ')[0] + '.');
  }

  function openRolePicker(acc, current) {
    const s = U.sheet('<h2 class="sh-t">Como você quer entrar?</h2><p class="muted">Sua conta tem mais de um perfil. Escolha um. Você pode trocar depois.</p><div class="col gap">' +
      acc.roles.map(r => '<button class="role-card" data-role="' + r + '">' + ic(ROLES[r].icon) + '<span><b>' + esc(ROLES[r].label) + '</b><small>' + esc(ROLES[r].desc) + '</small></span>' + ic('chev-r') + '</button>').join('') + '</div>', { label: 'Escolher perfil' });
    s.$$('[data-role]').forEach(b => b.onclick = () => {
      s.close();
      if (current) S.setActive(b.dataset.role); else S.login(acc, b.dataset.role);
      location.hash = 'inicio';
      IASD.app.render();
    });
  }
  A.switchRole = () => {
    const se = S.state.session;
    if (se && se.roles.length > 1) openRolePicker({ email: se.email, name: se.name, roles: se.roles }, true);
  };
})();
