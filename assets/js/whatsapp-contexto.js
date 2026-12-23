// WhatsApp com contexto: o botão verde já leva a mensagem certa, dizendo o que a pessoa viu
// ou o que ela começou a pedir no formulário. Nada é enviado sozinho: ela lê e manda.
// Se qualquer coisa falhar, o botão segue com a mensagem de sempre.
(function () {
  const zap = document.querySelector('a.zap');
  const numero = zap && (zap.href.match(/wa\.me\/(\d+)/) || [])[1];
  if (!numero) return;

  const padrao = zap.href;
  const NOMES = { senna: 'Senna Tech', gestao: 'Gestão Wave', ore: 'Ore Comigo', convite: 'Convite Digital' };
  let visto = ''; // o último projeto que esteve à vista

  function mensagem() {
    const campo = document.getElementById('pedido');
    const ideia = ((campo && campo.value) || '').trim().replace(/\s+/g, ' ');
    if (ideia.length >= 5) {
      const corte = ideia.length > 200 ? ideia.slice(0, 200) + '…' : ideia;
      return 'Olá, Matheus! Vi seu portfólio e quero conversar sobre isto: "' + corte + '"';
    }
    if (visto) return 'Olá, Matheus! Vi o projeto ' + visto + ' no seu portfólio e quero conversar.';
    return '';
  }

  // O endereço é lido só na hora do toque, então basta atualizar um instante antes.
  function atualizar() {
    const texto = mensagem();
    zap.href = texto ? 'https://wa.me/' + numero + '?text=' + encodeURIComponent(texto) : padrao;
  }
  ['pointerdown', 'touchstart', 'mouseover', 'focus'].forEach((nome) => zap.addEventListener(nome, atualizar));

  // Na viagem animada, o novo.js avisa qual cena está à vista.
  window.addEventListener('cena:mudou', (e) => {
    const nome = NOMES[e.detail && e.detail.id];
    if (nome) visto = nome;
  });
  // Na página parada, cada projeto é um bloco comum.
  if (!document.documentElement.classList.contains('anima') && 'IntersectionObserver' in window) {
    const olho = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => { if (e.isIntersecting) visto = NOMES[e.target.id]; }),
      { rootMargin: '-45% 0px -45% 0px' },
    );
    Object.keys(NOMES).forEach((id) => {
      const cena = document.getElementById(id);
      if (cena) olho.observe(cena);
    });
  }

  // O formulário usa este link para oferecer o WhatsApp logo depois de enviar o pedido.
  window.linkDoZap = (texto) => 'https://wa.me/' + numero + '?text=' + encodeURIComponent(texto);
})();
