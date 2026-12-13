/* Configuração e conteúdo fixo do app. */
(function () {
  const addr = 'R. Rio Volga, 33 - Mansour, Uberlândia - MG, 38414-430';
  IASD.CONFIG = {
    demo: false, // app publicado: instalação, notificações e Firebase reais. (No protótipo era true.)
    desktopMembers: true, // true: membros também usam o site completo no computador. false: no computador o membro vê "Abra no celular".
    appName: 'Adventistas Mansour',
    shortName: 'Adv Mansour',
    churchName: 'Igreja Adventista do Sétimo Dia',
    neighborhood: 'Mansour',
    city: 'Uberlândia',
    uf: 'MG',
    address: addr,
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Igreja Adventista do Sétimo Dia ' + addr),
    instagram: 'iasdmansour',
    mission: 'Missão Mineira Oeste',
    whatsapp: '', // número da igreja com DDD (ainda não informado)
    giveUrl: 'https://giving.7me.app/guest-donation/church/4c925bbb-afdd-4947-bf04-62fdbaa20337',
    retentionDays: 365, // guarda das solicitações de Desbravadores (LGPD)
  };

  /* Cores da paleta do Manual de Marca (Divisão Sul-Americana, v1.8). */
  IASD.CATS = {
    culto: { label: 'Culto', c1: '#2F557F', c2: '#003366' },
    escola: { label: 'Escola Sabatina', c1: '#3E8391', c2: '#2A5C67' },
    dbv: { label: 'Desbravadores', c1: '#E36520', c2: '#9A4313' },
    jovens: { label: 'Jovens', c1: '#4B207F', c2: '#33165A' },
    familia: { label: 'Família', c1: '#7F264A', c2: '#561A32' },
    social: { label: 'Ação social', c1: '#448D21', c2: '#2D6016' },
    musica: { label: 'Música', c1: '#C7791A', c2: '#8A520F' },
    outros: { label: 'Outros', c1: '#5E3929', c2: '#3F271C' }
  };


  IASD.ROLES = {
    adm: { label: 'ADM IAM', desc: 'Administra tudo: usuários, eventos, avisos e solicitações.', icon: 'shield' },
    comunicador: { label: 'Comunicador', desc: 'Cria e gerencia eventos, avisos e a programação dos cultos.', icon: 'megaphone' },
    lider_dbv: { label: 'Líder Desbravadores', desc: 'Recebe e acompanha os pedidos de quem tem interesse no clube.', icon: 'compass' }
  };

  const B = (n, t, d) => ({ n, t, d });
  IASD.CONTENT = {
    stats: [
      { to: 24.4, dec: 1, suf: ' mi', label: 'membros no mundo', note: 'fim de 2025' },
      { to: 106936, dec: 0, suf: '', label: 'igrejas organizadas', note: 'fim de 2025' },
      { to: 1.29, dec: 2, suf: ' mi', label: 'batismos em um ano', note: '2025' },
      { to: 200, dec: 0, suf: '+', label: 'países e territórios', note: 'com obra adventista' }
    ],
    world: [
      { y: '1844', t: 'O Grande Desapontamento', d: 'Milhares de seguidores de William Miller esperavam a volta de Jesus em 22 de outubro. A data passou, mas o estudo da Bíblia continuou e deu origem ao movimento adventista.' },
      { y: '1860', t: 'O nome é escolhido', d: 'Em 1.º de outubro, em Battle Creek (Michigan, EUA), os pioneiros adotam o nome Adventista do Sétimo Dia: a volta de Jesus (advento) e o sábado, o sétimo dia.' },
      { y: '1863', t: 'A igreja é organizada', d: 'Em 21 de maio, delegados reunidos em Battle Creek organizam a Associação Geral. A igreja nasce com cerca de 3.500 membros.' },
      { y: '1866', t: 'Cuidado com a saúde', d: 'Abre em Battle Creek o primeiro centro de saúde adventista. Cuidar do corpo passa a fazer parte da missão.' },
      { y: '1872', t: 'Educação adventista', d: 'Começa, também em Battle Creek, o sistema de escolas que hoje reúne milhares de instituições pelo mundo.' },
      { y: '1997', t: 'O símbolo da igreja', d: 'O símbolo com cruz, Bíblia aberta e chama que conhecemos hoje está em uso desde 1997.' },
      { y: '2005', t: '28 crenças fundamentais', d: 'A Sessão Mundial, em St. Louis, adota a 28.ª crença, "Crescendo em Cristo".' },
      { y: '2025', t: 'Sessão Mundial em St. Louis', d: 'Delegados de todo o planeta se reúnem e elegem o pastor Erton Köhler presidente da Igreja mundial.' }
    ],
    brazil: [
      { y: 'Século 19', t: 'A mensagem chega pelo Sul', d: 'As primeiras publicações e os primeiros adventistas chegam por meio das colônias de imigrantes alemães no Sul do país.' },
      { y: '1895', t: 'Missionário pioneiro', d: 'Em fevereiro, o pastor Frank Westphal chega ao Brasil para organizar as comunidades adventistas.' },
      { y: '1896', t: 'Primeira igreja e primeira escola', d: 'Nasce a primeira igreja adventista do país, em Gaspar (SC), e abre a primeira escola, em Curitiba (PR).' },
      { y: '1950', t: 'Chegam os Desbravadores', d: 'O clube para meninos e meninas de 10 a 15 anos começa sua história no Brasil.' },
      { y: 'Hoje', t: 'Missão Mineira Oeste', d: 'A Missão Mineira Oeste reúne igrejas do oeste de Minas, com atuação em Uberlândia e Nova Serrana. A igreja do Mansour faz parte dela, dentro da União Sudeste Brasileira.' }
    ],
    levels: [
      { t: 'Associação Geral', d: 'Sede mundial da Igreja' },
      { t: 'Divisão Sul-Americana', d: 'Coordena a obra na América do Sul' },
      { t: 'União Sudeste Brasileira', d: 'Rio de Janeiro, Minas Gerais e Espírito Santo' },
      { t: 'Missão Mineira Oeste', d: 'Igrejas de Uberlândia e região' },
      { t: 'Igreja do Mansour', d: 'Uberlândia, MG' }
    ],
    symbols: [
      { id: 'cross', t: 'A cruz', d: 'Fica no centro e lembra o sacrifício de Cristo, o coração do evangelho.' },
      { id: 'book', t: 'A Bíblia aberta', d: 'Forma a base do símbolo. Mostra que as crenças da igreja nascem das Escrituras.' },
      { id: 'flame', t: 'A chama', d: 'Lembra o Espírito Santo, que renova, une e capacita a igreja. Aponta para cima, para a volta de Jesus.' },
      { id: 'three', t: 'Três linhas', d: 'Representam as três mensagens dos anjos de Apocalipse 14, levadas ao mundo todo.' }
    ],
    beliefGroups: [
      { t: 'Deus', items: [
        B(1, 'As Escrituras Sagradas', 'A Bíblia é a Palavra de Deus e a revelação segura da Sua vontade.'),
        B(2, 'A Trindade', 'Um só Deus em três Pessoas: Pai, Filho e Espírito Santo.'),
        B(3, 'O Pai', 'Deus Pai é Criador, Fonte e Sustentador de tudo.'),
        B(4, 'O Filho', 'Jesus Cristo é Deus, veio como homem, viveu, morreu e ressuscitou por nós.'),
        B(5, 'O Espírito Santo', 'Atua na criação, inspira as Escrituras e renova quem crê.')
      ] },
      { t: 'Ser humano', items: [
        B(6, 'A Criação', 'Deus é o Criador de todas as coisas, conforme as Escrituras.'),
        B(7, 'A Natureza Humana', 'Fomos criados à imagem de Deus, com corpo, mente e espírito, e dependemos Dele.')
      ] },
      { t: 'Salvação', items: [
        B(8, 'O Grande Conflito', 'Toda a humanidade vive um conflito entre Cristo e Satanás. Cristo vence.'),
        B(9, 'A Vida, Morte e Ressurreição de Cristo', 'Por Cristo, Deus providenciou a salvação.'),
        B(10, 'A Experiência da Salvação', 'Somos salvos pela graça, mediante a fé em Jesus.'),
        B(11, 'Crescendo em Cristo', 'Crescemos pela oração, pelo estudo da Palavra e pela comunhão diária com Jesus.')
      ] },
      { t: 'A Igreja', items: [
        B(12, 'A Igreja', 'A comunidade de quem confessa Jesus como Senhor e Salvador.'),
        B(13, 'O Remanescente e sua Missão', 'A igreja proclama as três mensagens angélicas de Apocalipse 14.'),
        B(14, 'A Unidade no Corpo de Cristo', 'Somos um só corpo, de todas as nações e culturas.'),
        B(15, 'O Batismo', 'Por imersão, simboliza morte e ressurreição com Cristo.'),
        B(16, 'A Ceia do Senhor', 'Lembra o sacrifício de Jesus e inclui o lava-pés.'),
        B(17, 'Dons e Ministérios Espirituais', 'Deus dá dons a todos para servir à igreja e à comunidade.'),
        B(18, 'O Dom de Profecia', 'Esse dom se manifestou no ministério de Ellen G. White.')
      ] },
      { t: 'Vida cristã', items: [
        B(19, 'A Lei de Deus', 'Os Dez Mandamentos expressam o amor e a vontade de Deus.'),
        B(20, 'O Sábado', 'O sétimo dia é um tempo de descanso, culto e comunhão.'),
        B(21, 'Mordomia', 'Somos administradores do tempo, dos talentos e dos bens que Deus nos dá.'),
        B(22, 'Conduta Cristã', 'Uma vida de pureza, saúde e simplicidade honra a Deus.'),
        B(23, 'Casamento e Família', 'Instituídos por Deus, pedem amor, fidelidade e respeito.')
      ] },
      { t: 'O futuro', items: [
        B(24, 'O Ministério de Cristo no Santuário Celestial', 'Jesus intercede por nós no santuário celestial.'),
        B(25, 'A Segunda Vinda de Cristo', 'A volta de Jesus é a esperança abençoada da igreja.'),
        B(26, 'Morte e Ressurreição', 'A morte é descanso até a ressurreição na volta de Jesus.'),
        B(27, 'O Milênio e o Fim do Pecado', 'O pecado terá um fim definitivo.'),
        B(28, 'A Nova Terra', 'Deus fará novos céus e nova terra, onde os salvos viverão para sempre.')
      ] }
    ],
    mission: 'Fazer discípulos de Jesus Cristo, que vivam como testemunhas do Seu amor e anunciem a todos os povos o evangelho eterno das três mensagens angélicas, em preparação para a Sua breve volta.',
    sources: [
      { t: 'Estatísticas mundiais 2025 (Atlas Adventista)', u: 'https://adventistatlas.org/' },
      { t: 'História da Igreja Adventista (adventist.org)', u: 'https://adventist.org/who-are-seventh-day-adventists/history-of-seventh-day-adventists/' },
      { t: 'O símbolo da Igreja (Northwest Adventists)', u: 'https://nwadventists.com/news/2004/01/adventist-logo' },
      { t: 'Identidade visual adventista', u: 'https://www.adventist.design/global-elements/the-church-symbol/' },
      { t: 'Desbravadores no Brasil (Divisão Sul-Americana)', u: 'https://adventist.news/news/federal-senate-approves-national-pathfinder-day' },
      { t: 'Missão Mineira Oeste', u: 'https://mmo.adventistas.org/' },
      { t: 'União Sudeste Brasileira (USeB)', u: 'http://useb.adventistas.org/' }
    ],
    dbv: {
      motto: 'O amor de Cristo me motiva',
      classes: [
        { age: 10, t: 'Amigo' }, { age: 11, t: 'Companheiro' }, { age: 12, t: 'Pesquisador' },
        { age: 13, t: 'Pioneiro' }, { age: 14, t: 'Excursionista' }, { age: 15, t: 'Guia' }
      ],
      voto: [
        { i: 'check', t: 'Puro, bondoso e leal', d: 'Pela graça de Deus, eu me comprometo a viver assim.' },
        { i: 'book', t: 'Guardar a Lei', d: 'Eu me comprometo a seguir a Lei do Desbravador.' },
        { i: 'heart', t: 'Servo de Deus, amigo de todos', d: 'Eu me comprometo a servir a Deus e a ser amigo de todos.' }
      ],
      lei: ['Devoção matinal', 'Cumprir a minha parte', 'Cuidar do corpo', 'Consciência limpa', 'Ser cortês e obediente', 'Reverência na casa de Deus', 'Um cântico no coração', 'Ir aonde Deus mandar'],
      acts: [
        { k: 'tent', t: 'Acampamentos', d: 'Noites sob as estrelas, fogo de conselho e amizades que duram.' },
        { k: 'star', t: 'Especialidades', d: 'Mais de uma centena de áreas para aprender: natureza, artes, saúde, habilidades manuais.' },
        { k: 'heart', t: 'Serviço', d: 'Ações que ajudam a comunidade e ensinam a servir.' },
        { k: 'book', t: 'Estudo da Bíblia', d: 'Classes que levam a conhecer Jesus e a viver a fé no dia a dia.' },
        { k: 'flag', t: 'Ordem unida', d: 'Marcha, disciplina e união que aparecem nos desfiles e investiduras.' },
        { k: 'peak', t: 'Vida ao ar livre', d: 'Trilhas, orientação, nós e amarras: aventura com propósito.' }
      ]
    },
    privacy: 'Usamos o nome, a data de nascimento, o contato do responsável e a mensagem apenas para a liderança dos Desbravadores falar com você sobre o clube. Os dados ficam guardados por até 12 meses e depois são apagados. Você pode pedir a exclusão a qualquer momento falando com a liderança do clube.'
  };
})();
