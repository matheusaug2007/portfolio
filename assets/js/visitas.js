// Conta as visitas do site para o painel: quem entrou, até onde foi e no que clicou.
// Sem dado pessoal e sem cookie para quem visita: só um código sorteado, no próprio navegador.
// Se qualquer coisa falhar, o site segue normal.
(function () {
  // Não conta: a prévia do painel, o computador de quem está desenvolvendo e robôs.
  if (window.parent !== window || navigator.webdriver) return;
  if (!/(^|\.)matheuscode\.dev\.br$/.test(location.hostname)) return;

  let visitante;
  let jaContou;
  try {
    // Quem entrou no painel neste navegador é o dono: as visitas dele não contam.
    const login = 'sb-vmtkemyvpesduoadbxca-auth-token';
    if (localStorage.getItem(login) || /(^|; )visita-dono=sim/.test(document.cookie)) {
      localStorage.setItem('visita-dono', 'sim');
    }
    // O login ficava guardado aqui quando o painel era neste endereço. Agora é só lixo exposto.
    if (location.hostname === 'www.matheuscode.dev.br') localStorage.removeItem(login);
    if (localStorage.getItem('visita-dono')) return;

    visitante = localStorage.getItem('visita-codigo');
    if (!visitante) {
      visitante = crypto.randomUUID();
      localStorage.setItem('visita-codigo', visitante);
    }
    jaContou = new Set(JSON.parse(sessionStorage.getItem('visita-contados') || '[]'));
  } catch {
    return;
  }

  const aparelho = matchMedia('(max-width: 768px), (pointer: coarse)').matches ? 'celular' : 'computador';

  // De onde a pessoa veio, pelo link de campanha (?utm_source=) ou pelo site anterior.
  function origem() {
    const marcado = new URLSearchParams(location.search).get('utm_source') || '';
    let site = '';
    try {
      site = new URL(document.referrer).hostname.replace(/^www\./, '');
    } catch { /* entrou digitando o endereço */ }
    if (/(^|\.)matheuscode\.dev\.br$/.test(site)) site = '';
    const texto = (marcado || site).toLowerCase();
    const conhecidos = [
      ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['fb.', 'Facebook'], ['whatsapp', 'WhatsApp'],
      ['wa.me', 'WhatsApp'], ['google', 'Google'], ['bing', 'Bing'], ['linkedin', 'LinkedIn'],
      ['lnkd.in', 'LinkedIn'], ['github', 'GitHub'],
    ];
    const achado = conhecidos.find(([pedaco]) => texto.includes(pedaco));
    return achado ? achado[1] : texto;
  }

  // Cada coisa conta uma vez por visita (rolar para cima e para baixo não soma).
  function registrar(acao, detalhe = '', deOnde = '') {
    const chave = acao + '|' + detalhe;
    if (jaContou.has(chave)) return;
    jaContou.add(chave);
    try {
      sessionStorage.setItem('visita-contados', JSON.stringify([...jaContou]));
    } catch { /* sem espaço: conta mesmo assim */ }
    fetch(window.SUPABASE_URL + '/rest/v1/rpc/registrar_visita', {
      method: 'POST',
      keepalive: true, // o clique pode abrir outra página antes da resposta
      headers: { apikey: window.SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ quem: visitante, o_que: acao, qual: detalhe, de_onde: deOnde, em_que: aparelho }),
    }).catch(() => {});
  }

  registrar('entrou', '', origem());
  window.registrarVisita = registrar; // usado pelo formulário de orçamento

  // "Viu" é quando a parte do site chega no meio da tela.
  // Na página parada (e no portfólio antigo) cada parte é um bloco comum, que dá para observar.
  const partes = { projects: 'viu_projetos', contact: 'viu_contato' };
  const PROJETOS = ['senna', 'gestao', 'ore', 'convite', 'jogo'];
  const animada = document.documentElement.classList.contains('anima');
  if (!animada) {
    PROJETOS.forEach((id) => { partes[id] = 'viu_projetos'; });
    partes.bora = 'viu_contato';
  }
  // Na viagem animada as cenas ficam empilhadas no mesmo palco: quem sabe qual está à vista é o novo.js.
  window.addEventListener('cena:mudou', (e) => {
    const id = e.detail && e.detail.id;
    if (PROJETOS.includes(id)) registrar('viu_projetos');
    else if (id === 'bora') registrar('viu_contato');
  });
  if ('IntersectionObserver' in window) {
    const olho = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        registrar(partes[e.target.id]);
        olho.unobserve(e.target);
      }),
      { rootMargin: '-45% 0px -45% 0px' },
    );
    Object.keys(partes).forEach((id) => {
      const parte = document.getElementById(id);
      if (parte) olho.observe(parte);
    });
  }

  // Nome do projeto de um link da vitrine (o botão em cima da tela só tem o endereço).
  function nomeDoProjeto(link) {
    const texto = link.closest('.sc-text')
      || [...document.querySelectorAll('.project-link')].find((a) => a.href === link.href)?.closest('.sc-text');
    return texto?.querySelector('.project-title')?.textContent.trim() || '';
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a');
    if (!link) return;
    if (link.matches('.project-link, #scOpen')) {
      const nome = nomeDoProjeto(link);
      if (nome) registrar('projeto', nome);
    } else if (link.matches('.projeto a.abrir')) {
      // página nova: o nome do projeto é o título da cena ("Senna Tech")
      const nome = link.closest('.projeto').querySelector('.titulo')?.textContent.replace(/\s+/g, ' ').trim();
      if (nome) registrar('projeto', nome);
    } else if (link.matches('[data-wa], [href*="wa.me/"]')) registrar('whatsapp');
    else if (link.matches('[data-link="linkedin"]')) registrar('linkedin');
    else if (link.matches('[data-link="github"]')) registrar('github');
    else if (link.id === 'emailLink') registrar('email');
  }, true); // antes dos outros, que podem parar o clique
})();
