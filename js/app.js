/* Estrutura do app: decide qual tela mostrar, navegação, menu, notificações e controles do protótipo. */
(function () {
  const { U, store: S, CONFIG: C, ROLES } = IASD;
  const { $, esc, ic } = U;
  const A = IASD.acts;
  const App = IASD.app = {};
  const ROUTES = ['inicio', 'eventos', 'dizimos', 'quem-somos', 'desbravadores', 'painel'];
  /* Início fica no meio da barra. O Painel dos líderes mora na barra do topo, para a barra de baixo seguir com 5 abas. */
  const TABS = [
    { id: 'eventos', label: 'Eventos', short: 'Eventos', icon: 'calendar' },
    { id: 'dizimos', label: 'Dízimos e ofertas', short: 'Dízimos', icon: 'heart' },
    { id: 'inicio', label: 'Início', short: 'Início', icon: 'home', home: true },
    { id: 'quem-somos', label: 'Quem somos', short: 'Quem somos', icon: 'church' },
    { id: 'desbravadores', label: 'Desbravadores', short: 'Desbravadores', icon: 'compass' }
  ];
  const PANEL_TAB = { id: 'painel', label: 'Painel', short: 'Painel', icon: 'sliders' };
  let route = 'inicio', shell = false;

  function realDevice() {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const mobile = ios || /Android|Mobile/i.test(ua);
    return {
      formFactor: mobile ? 'mobile' : 'desktop',
      platform: ios ? 'ios' : 'android',
      installed: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
      notif: 'Notification' in window ? Notification.permission : 'denied'
    };
  }
  App.device = () => (C.demo ? S.state.device : realDevice());

  function flow() {
    if (!S.state.configured) return 'setup';
    if (!S.state.ready) return 'boot';
    const d = App.device();
    if (d.formFactor === 'mobile' && (!d.installed || d.notif !== 'granted')) return 'gate';
    if (!S.state.mode) return 'welcome';
    if (S.state.mode === 'member' && d.formFactor === 'desktop' && !C.desktopMembers) return 'desktop-member';
    if (S.state.mode === 'leader' && !S.state.session) return 'welcome';
    return 'shell';
  }

  function fromHash() {
    const h = location.hash.replace('#', '');
    let r = ROUTES.indexOf(h) >= 0 ? h : 'inicio';
    if (r === 'painel' && !S.isLeader()) r = 'inicio';
    return r;
  }

  const tabMeta = id => TABS.concat([PANEL_TAB]).find(x => x.id === id) || TABS[2];

  function shellHTML() {
    return '<header class="topbar" id="top"></header><main class="view" id="view" tabindex="-1"></main><nav class="nav" id="nav" aria-label="Seções do app"></nav>';
  }

  /* No computador a navegação fica no topo, em ordem de leitura. No celular, a barra de baixo mantém o Início no meio. */
  const DESK_ORDER = ['inicio', 'eventos', 'dizimos', 'quem-somos', 'desbravadores'];

  function chrome() {
    const t = tabMeta(route), leader = S.isLeader(), unread = S.unread();
    const role = leader ? '<span class="role-pill">' + esc(ROLES[S.role()].label) + '</span>' : '';
    const links = DESK_ORDER.map(id => TABS.find(x => x.id === id)).map(x =>
      '<a href="#' + x.id + '" class="tb-i' + (x.id === route ? ' on' : '') + '"' + (x.id === route ? ' aria-current="page"' : '') + '>' +
      '<span>' + (x.id === 'dizimos' ? 'Dízimos<span class="l-x"> e ofertas</span>' : esc(x.label)) + '</span></a>').join('');
    const actions = (leader ? '<a class="icon-btn pn' + (route === 'painel' ? ' on' : '') + '" href="#painel" aria-label="Painel de ' + esc(ROLES[S.role()].label) + '"' + (route === 'painel' ? ' aria-current="page"' : '') + '>' + ic('sliders') + '<span class="pn-l">Painel</span></a>' : '') +
      '<button class="icon-btn" data-act="bell" aria-label="Notificações' + (unread ? ', ' + unread + ' novas' : '') + '">' + ic('bell') + (unread ? '<i class="dot">' + unread + '</i>' : '') + '</button>' +
      '<button class="icon-btn" data-act="menu" aria-label="Abrir menu">' + ic('menu') + '</button>';
    $('#top').innerHTML = '<div class="tb-in">' +
      '<div class="brand brand-m"><span class="brand-t"><b>' + esc(route === 'inicio' ? C.appName : t.label) + '</b>' + role + '</span></div>' +
      '<a class="brand brand-d" href="#inicio" aria-label="' + esc(C.appName) + ', início">' + U.mark('brand-mark') + '<span class="brand-t"><b>' + esc(C.appName) + '</b>' + role + '</span></a>' +
      '<nav class="tb-nav" aria-label="Seções do app">' + links + '</nav>' +
      '<div class="top-r">' + actions + '</div></div>';
    $('#nav').innerHTML = TABS.map(x => '<a href="#' + x.id + '" class="nav-i' + (x.home ? ' home' : '') + (x.id === route ? ' on' : '') + '"' + (x.id === route ? ' aria-current="page"' : '') + '>' +
      (x.home ? '<span class="nav-home">' + U.mark('nav-sym') + '</span>' : ic(x.icon)) + '<span class="nav-l">' + esc(x.id === 'dizimos' ? 'Dízimos' : x.label) + '</span></a>').join('');
  }

  function view(keepScroll) {
    const el = $('#view'); if (!el) return;
    const ae = document.activeElement;
    if (keepScroll && ae && ae.closest && ae.closest('#view form')) return; // não apaga o que a pessoa está digitando
    const v = IASD.views[route];
    const top = el.scrollTop;
    el.innerHTML = v.html();
    if (v.mount) v.mount(el);
    el.scrollTop = keepScroll ? top : 0;
  }

  App.render = function () {
    const f = flow(), root = $('#app');
    root.dataset.f = f;
    if (f === 'shell') {
      if (!shell) { root.innerHTML = shellHTML(); shell = true; route = fromHash(); }
      chrome(); view(true);
    } else {
      shell = false;
      root.innerHTML = f === 'gate' ? IASD.gate.html() : f === 'welcome' ? IASD.welcome.html() : f === 'setup' ? IASD.welcome.setup() : f === 'boot' ? IASD.welcome.boot() : IASD.welcome.desktopMember();
    }
  };

  const wide = matchMedia('(min-width:900px)');
  const onWide = () => { if (shell) { chrome(); view(true); } };
  if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);

  window.addEventListener('hashchange', () => {
    if (!shell) return;
    const r = fromHash(); if (r === route) return;
    route = r; chrome(); view(false);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !C.demo) App.render(); });

  /* Delegação de eventos */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName !== 'A') e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && A[el.dataset.change]) A[el.dataset.change](el, e); });
  document.addEventListener('input', e => { const el = e.target; if (el.dataset && el.dataset.mask === 'phone') el.value = U.maskPhone(el.value); });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    const fn = IASD.forms[f.dataset.form]; if (fn) fn(f, e);
  });

  const closeAll = () => U.$$('.sheet-wrap').forEach(w => w.close && w.close());
  A.closeAll = closeAll;

  /* Menu */
  A.menu = () => {
    const d = App.device(), leader = S.isLeader(), se = S.state.session;
    const status = (ok, t) => '<li class="' + (ok ? 'ok' : 'bad') + '">' + ic(ok ? 'check' : 'x') + '<span>' + esc(t) + '</span></li>';
    U.sheet('<div class="menu-user">' + (leader
      ? '<span class="av lg">' + esc(se.name.charAt(0)) + '</span><div><b>' + esc(se.name) + '</b><small>' + esc(se.email) + '</small><span class="role-pill">' + esc(ROLES[S.role()].label) + '</span></div>'
      : '<span class="av lg">' + ic('user') + '</span><div><b>Modo membro</b><small>Você usa o app sem cadastro.</small></div>') + '</div>' +
      '<ul class="status">' + (d.formFactor === 'mobile' ? status(d.installed, d.installed ? 'App instalado' : 'App não instalado') : '') + status(d.notif === 'granted', d.notif === 'granted' ? 'Notificações ativas' : 'Notificações desligadas') + '</ul>' +
      (!C.demo && d.formFactor !== 'mobile' && d.notif === 'default' ? '<button class="btn mb" data-act="menuNotif">' + ic('bell') + ' Ativar notificações neste computador</button>' : '') +
      (!C.demo && d.formFactor !== 'mobile' && d.notif === 'denied' ? '<p class="fine mb">As notificações estão bloqueadas neste navegador. Para liberar, clique no cadeado ao lado do endereço do site e permita Notificações.</p>' : '') +
      '<div class="col gap">' +
      (leader && se.roles.length > 1 ? '<button class="btn ghost" data-act="menuSwitch">' + ic('users') + ' Trocar de perfil</button>' : '') +
      '<button class="btn ghost" data-act="menuLogout">' + ic('logout') + (leader ? ' Sair da conta' : ' Sair') + '</button>' +
      '</div>' +
      '<p class="fine mt center">' + esc(C.shortName) + ' · versão ' + (IASD.VERSION || '1.0') + '</p>', { label: 'Menu' });
  };
  A.menuNotif = async () => {
    try { const r = await Notification.requestPermission(); if (r === 'granted' && IASD.push) await IASD.push.register(); } catch (e) { /* navegador sem suporte */ }
    closeAll(); App.render();
  };
  A.menuSwitch = () => { closeAll(); setTimeout(A.switchRole, 230); };
  A.menuLogout = () => { closeAll(); S.logout(); location.hash = ''; };

  /* Central de notificações */
  A.bell = () => {
    const list = S.myNotifs();
    U.sheet('<div class="row between"><h2 class="sh-t">Notificações</h2>' + (list.some(n => !n.read) ? '<button class="btn ghost sm" data-act="readAll">Marcar como lidas</button>' : '') + '</div>' +
      (list.length ? '<ul class="notifs">' + list.map(n => '<li class="' + (n.read ? '' : 'new') + '"><span class="n-ic">' + ic(IASD.ui.notifIcon(n.kind)) + '</span><span class="n-tx"><b>' + esc(n.title) + '</b><span>' + esc(n.body) + '</span><small>' + esc(U.cap(U.relDay(new Date(n.ts)))) + ', ' + U.time(new Date(n.ts)) + '</small></span></li>').join('') + '</ul>' : IASD.ui.empty('bell', 'Nada por aqui', 'Os avisos da igreja aparecem neste lugar.')),
      { label: 'Notificações', noFocus: true, onClose: () => { if (S.unread()) S.markAllRead(); } });
  };
  A.readAll = el => { S.markAllRead(); closeAll(); };

  S.on(() => App.render());
  App.render();
  if (!C.demo) {
    if (S.state.ready === false) { const off = setInterval(() => { if (S.state.ready) { clearInterval(off); afterBoot(); } }, 200); } else afterBoot();
  }
  function afterBoot() {
    const bad = S.takeLoginError && S.takeLoginError();
    if (bad) U.toast(bad + ' não está cadastrada. Peça ao ADM IAM para cadastrar este Gmail.', 'warn');
    if (App.device().notif === 'granted' && IASD.push) IASD.push.register();
  }
})();
