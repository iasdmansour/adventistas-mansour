/* Tela fixa de início: o app só abre instalado e com notificações ativas (no celular). */
(function () {
  const { U, store: S, CONFIG: C } = IASD;
  const { esc, ic } = U;
  let deferred = null;

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (!C.demo && IASD.app) IASD.app.render(); });
  window.addEventListener('appinstalled', () => { if (!C.demo && IASD.app) IASD.app.render(); });

  const iosSteps = () =>
    '<ol class="mini">' +
    '<li>' + ic('phone') + '<span>Abra este endereço no <b>Safari</b> (iOS 16.4 ou mais novo).</span></li>' +
    '<li>' + ic('share') + '<span>Toque em <b>Compartilhar</b>, na barra de baixo.</span></li>' +
    '<li>' + ic('plus') + '<span>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</span></li>' +
    '<li>' + ic('check') + '<span>Feche o Safari e abra o app pelo <b>novo ícone</b>.</span></li></ol>' +
    (C.demo ? '<button class="btn ghost sm" data-act="gInstall">Simular: já adicionei à tela de início</button>' : '');

  const androidSteps = () =>
    '<p>Instale o app para ele abrir como os outros aplicativos do seu celular.</p>' +
    '<button class="btn" data-act="gInstall">' + ic('download') + ' Instalar app</button>' +
    '<p class="fine">Se o botão não funcionar, toque nos três pontos do Chrome e escolha <b>Instalar app</b>. Já instalou? Abra o app pelo ícone <b>Adv Mansour</b> na tela inicial do celular.</p>';

  const deniedHelp = ios => ios
    ? '<ol class="mini"><li>' + ic('sliders') + '<span>Abra <b>Ajustes</b> do iPhone.</span></li><li>' + ic('bell') + '<span>Toque em <b>Notificações</b> e procure <b>Adv Mansour</b>.</span></li><li>' + ic('check') + '<span>Ligue <b>Permitir notificações</b>.</span></li></ol>'
    : '<ol class="mini"><li>' + ic('sliders') + '<span>Abra <b>Configurações</b> do Android e toque em <b>Apps</b>.</span></li><li>' + ic('bell') + '<span>Escolha <b>Adv Mansour</b> e toque em <b>Notificações</b>.</span></li><li>' + ic('check') + '<span>Ligue <b>Permitir notificações</b>.</span></li></ol>';

  function notifBlock(d) {
    if (!d.installed) return '<p class="muted">Disponível depois de instalar o app' + (d.platform === 'ios' ? ' e abri-lo pelo ícone' : '') + '.</p>';
    if (d.notif === 'denied') {
      return '<div class="alert">' + ic('alert') + '<div><b>As notificações estão bloqueadas.</b><span>O app não funciona sem elas. Libere nas configurações do aparelho:</span></div></div>' +
        deniedHelp(d.platform === 'ios') +
        '<button class="btn" data-act="gRecheck">' + ic('check') + ' Já liberei, verificar de novo</button>';
    }
    return '<p>Toque no botão e escolha <b>Permitir</b> quando o celular perguntar.</p>' +
      '<button class="btn" data-act="gNotif">' + ic('bell') + ' Ativar notificações</button>' +
      '<p class="fine warn-line">Sem as notificações o app não abre. Vamos insistir até você ativar.</p>';
  }

  IASD.gate = {
    html() {
      const d = IASD.app.device();
      const s1 = d.installed, s2 = d.notif === 'granted';
      return '<section class="screen gate" aria-labelledby="gt">' +
        '<div class="gate-top">' + U.mark('gate-mark anim') + '<h1 id="gt">Falta pouco para entrar</h1>' +
        '<p>O app só funciona instalado no celular e com as notificações ativas. Assim você não perde cultos, eventos e avisos.</p></div>' +
        '<ol class="steps">' +
        '<li class="step ' + (s1 ? 'done' : 'now') + '"><span class="step-n">' + (s1 ? ic('check') : '1') + '</span><div class="step-b"><h2>Instalar o app</h2>' +
        (s1 ? '<p class="ok-line">App instalado neste aparelho.</p>' : (d.platform === 'ios' ? iosSteps() : androidSteps())) + '</div></li>' +
        '<li class="step ' + (s2 ? 'done' : (s1 ? 'now' : 'wait')) + '"><span class="step-n">' + (s2 ? ic('check') : '2') + '</span><div class="step-b"><h2>Ativar as notificações</h2>' +
        (s2 ? '<p class="ok-line">Notificações ativas.</p>' : notifBlock(d)) + '</div></li></ol>' +
        '<p class="gate-foot">' + ic('lock') + ' Não pedimos cadastro de membros. Só precisamos deste aparelho para enviar os avisos.</p></section>';
    }
  };

  const A = IASD.acts;

  A.gInstall = async () => {
    if (!C.demo) {
      if (deferred) {
        deferred.prompt();
        const r = await deferred.userChoice; deferred = null;
        if (r.outcome === 'accepted') U.toast('App instalado. Abra pelo ícone na tela inicial.');
        IASD.app.render();
      } else U.toast('Use o menu do navegador para instalar o app.');
      return;
    }
    if (S.state.device.platform === 'ios') { S.setDevice({ installed: true }); U.toast('App adicionado à tela de início.'); return; }
    const s = U.sheet('<div class="sys"><div class="sys-ic">' + U.mark() + '</div><h2 class="sh-t">Instalar app?</h2><p class="muted">Adventistas Mansour</p>' +
      '<div class="row end gap mt"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="sys-ok">Instalar</button></div>' +
      '<p class="fine mt">Simulação do aviso do Android. No celular real aparece o aviso do próprio Chrome.</p></div>', { label: 'Instalar app' });
    s.$('#sys-ok').onclick = () => { s.close(); S.setDevice({ installed: true }); U.toast('App instalado.'); };
  };

  A.gNotif = async () => {
    if (!C.demo) {
      try { const r = await Notification.requestPermission(); if (r === 'granted' && IASD.push) await IASD.push.register(); } catch (e) { /* navegador sem suporte */ }
      IASD.app.render();
      return;
    }
    const s = U.sheet('<div class="sys"><div class="sys-ic bell">' + ic('bell') + '</div><h2 class="sh-t">Adv Mansour quer enviar notificações</h2><p class="muted">Avisos de cultos, eventos e lembretes.</p>' +
      '<div class="col gap mt"><button class="btn" id="sys-yes">Permitir</button><button class="btn ghost" id="sys-no">Não permitir</button></div>' +
      '<p class="fine mt">Simulação do pedido do sistema.</p></div>', { label: 'Permissão de notificações' });
    s.$('#sys-yes').onclick = () => { s.close(); S.setDevice({ notif: 'granted' }); U.toast('Notificações ativadas. Tudo pronto.', 'ok'); };
    s.$('#sys-no').onclick = () => { s.close(); S.setDevice({ notif: 'denied' }); };
  };

  A.gRecheck = () => {
    if (!C.demo) { IASD.app.render(); return; }
    const s = U.sheet('<h2 class="sh-t">Configurações do aparelho</h2><p class="muted">Simulação: você ligou as notificações do Adv Mansour nas configurações?</p>' +
      '<div class="col gap mt"><button class="btn" id="rc-yes">Sim, liguei</button><button class="btn ghost" id="rc-no">Ainda não</button></div>', { label: 'Verificar notificações' });
    s.$('#rc-yes').onclick = () => { s.close(); S.setDevice({ notif: 'granted' }); U.toast('Notificações ativadas. Tudo pronto.', 'ok'); };
    s.$('#rc-no').onclick = () => { s.close(); U.toast('Ainda está bloqueado. O app só abre com as notificações ligadas.', 'warn'); };
  };
})();
