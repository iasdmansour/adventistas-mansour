/* Dízimos e ofertas: leva a pessoa ao 7me da igreja. O app não mostra o site dentro de si. */
(function () {
  const { U, CONFIG: C } = IASD;
  const { esc, ic } = U;

  IASD.views.dizimos = {
    html() {
      return '<div class="page give">' +
        '<section class="give-card rv">' +
        '<div class="give-ic">' + ic('heart') + '</div>' +
        '<h2>Dízimos e ofertas</h2>' +
        '<p>Devolver com alegria é uma forma de adorar a Deus e de sustentar a obra da igreja. A contribuição é feita no 7me, a plataforma da nossa igreja.</p>' +
        '<a class="btn lg" href="' + esc(C.giveUrl) + '" target="_blank" rel="noopener noreferrer">' + ic('ext') + ' Ir para o 7me</a>' +
        '<p class="fine">O 7me abre em uma nova aba. Para voltar, feche a aba ou volte ao app.</p>' +
        '</section>' +
        '<p class="fine center give-note rv">' + ic('lock') + '<span>O pagamento acontece no site do 7me. Este app não recebe nem guarda dados de cartão ou de conta.</span></p>' +
        '</div>';
    },
    mount(el) { U.reveal(el); }
  };
})();
