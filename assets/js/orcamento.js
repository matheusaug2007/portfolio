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

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (window.parent !== window) return; // prévia do painel: não envia nada

    const data = new FormData(form);
    if (data.get('empresa')) { form.reset(); return; } // robô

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
        form.reset();
        show('Pedido enviado! Respondo em breve.', true);
        if (window.umami) window.umami.track('pedido de orcamento');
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
