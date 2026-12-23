// Formulário de orçamento: chama a função `pedir_orcamento` no Supabase.
// Quem confere os dados e limita os envios é o banco; aqui é só a tela.
(function () {
  const form = document.getElementById('quoteForm');
  if (!form) return;
  const status = document.getElementById('quoteStatus');
  const button = form.querySelector('button[type="submit"]');

  const ERRORS = {
    pedido_invalido: 'Confira o nome, o WhatsApp ou e-mail e a mensagem.',
    pedido_repetido: 'Já recebi seu pedido. Respondo em breve!',
  };
  const FAILED = 'Não consegui enviar agora. Me chama no WhatsApp, pelo botão verde.';

  function show(text, ok) {
    status.textContent = text;
    status.classList.toggle('is-error', !ok);
  }

  // O campo aceita e-mail ou telefone: a máscara só vale enquanto parece telefone.
  const contato = form.elements.contato;
  const parecePhone = (text) => /^[\d()+\s-]*$/.test(text);

  // "(44) 99907-1031". Não passa do DDD mais 9 números.
  function maskPhone(text) {
    let digits = text.replace(/\D/g, '');
    if (digits.length >= 12 && digits.startsWith('55')) digits = digits.slice(2);
    digits = digits.slice(0, 11);
    if (digits.length <= 2) return digits && '(' + digits;
    const area = '(' + digits.slice(0, 2) + ') ';
    if (digits.length <= 6) return area + digits.slice(2);
    const cut = digits.length === 11 ? 7 : 6;
    return area + digits.slice(2, cut) + '-' + digits.slice(cut);
  }

  contato.addEventListener('input', () => {
    contato.value = parecePhone(contato.value)
      ? maskPhone(contato.value)
      // virou e-mail depois de começar com números: tira a máscara
      : contato.value.replace(/^\((\d{0,2})\)? ?(\d*)-?(\d*)/, '$1$2$3');
  });

  // Depois de enviar, quem quiser adiantar a conversa já tem o WhatsApp com a ideia na mensagem.
  function oferecerWhatsApp(nome, ideia) {
    if (!window.linkDoZap) return;
    const corte = ideia.length > 200 ? ideia.slice(0, 200) + '…' : ideia;
    const texto = 'Olá, Matheus! Sou ' + nome + '. Acabei de enviar um pedido pelo site e queria adiantar a conversa: "' + corte + '"';
    const link = document.createElement('a');
    link.href = window.linkDoZap(texto);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Quer adiantar? Me chama no WhatsApp.';
    status.append(' ', link);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (window.parent !== window) return; // prévia do painel: não envia nada

    const data = new FormData(form);
    if (data.get('empresa')) { form.reset(); return; } // robô

    if (parecePhone(contato.value) && contato.value.replace(/\D/g, '').length < 10) {
      show('Digite o WhatsApp com o DDD, ou um e-mail.', false);
      contato.focus();
      return;
    }

    button.disabled = true;
    show('Enviando…', true);
    try {
      const response = await fetch(window.SUPABASE_URL + '/rest/v1/rpc/pedir_orcamento', {
        method: 'POST',
        headers: { apikey: window.SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seu_nome: data.get('nome'),
          seu_contato: data.get('contato'),
          seu_pedido: data.get('pedido'),
        }),
      });
      if (response.ok) {
        const nome = String(data.get('nome') || '').trim();
        const ideia = String(data.get('pedido') || '').trim().replace(/\s+/g, ' ');
        form.reset();
        show('Pedido enviado! Respondo em breve.', true);
        oferecerWhatsApp(nome, ideia);
        if (window.umami) window.umami.track('pedido de orcamento');
        if (window.registrarVisita) window.registrarVisita('orcamento');
      } else {
        const error = await response.json().catch(() => ({}));
        show(ERRORS[error.message] || FAILED, error.message === 'pedido_repetido');
      }
    } catch {
      show(FAILED, false);
    }
    button.disabled = false;
  });
})();
