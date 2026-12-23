// Selo "no ar": ao lado de cada projeto (e no rodapé) mostra se o site está funcionando e quanto
// ficou no ar nos últimos dias. Os números vêm das conferências que o painel faz a cada 30 minutos.
// Só aparece quando há dados de verdade e o site está no ar agora; se algo falhar, nada aparece.
(function () {
  if (!window.SUPABASE_URL || !window.SUPABASE_KEY || !window.fetch) return;

  // "https://www.exemplo.com/algo" vira "exemplo.com", do mesmo jeito que o banco faz
  const host = (endereco) => {
    try { return new URL(endereco).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; }
  };
  const PROPRIO = 'matheuscode.dev.br';

  const botoes = Array.from(document.querySelectorAll('.projeto a.abrir[href^="http"]'));
  const enderecos = [PROPRIO];
  botoes.forEach((a) => { const h = host(a.href); if (h && !enderecos.includes(h)) enderecos.push(h); });

  function texto(s) {
    const pct = String(Number(s.porcentagem)).replace('.', ',') + '%';
    const quando = s.dias > 1 ? 'nos últimos ' + s.dias + ' dias' : 'nas últimas 24 horas';
    return pct + ' ' + quando;
  }

  function selo(s, comeco) {
    const el = document.createElement('small');
    el.className = 'no-ar';
    el.title = 'Conferido automaticamente a cada 30 minutos';
    el.textContent = comeco + texto(s);
    return el;
  }

  fetch(window.SUPABASE_URL + '/rest/v1/rpc/status_dos_sites', {
    method: 'POST',
    headers: { apikey: window.SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ enderecos }),
  })
    .then((r) => (r.ok ? r.json() : []))
    .then((lista) => {
      if (!Array.isArray(lista)) return;
      const porHost = {};
      lista.forEach((s) => { if (s && s.no_ar) porHost[s.endereco] = s; });

      botoes.forEach((a) => {
        const s = porHost[host(a.href)];
        if (!s) return;
        const el = selo(s, 'No ar · ');
        el.classList.add('sobe'); // na viagem animada, aparece junto com o botão
        a.insertAdjacentElement('afterend', el);
      });
      window.dispatchEvent(new Event('selo:chegou'));

      const meu = porHost[PROPRIO];
      const rodape = document.querySelector('.bora footer');
      if (meu && rodape) {
        const el = selo(meu, 'Este site no ar · ');
        const primeiroLink = rodape.querySelector('a');
        rodape.insertBefore(el, primeiroLink);
      }
    })
    .catch(() => {});
})();
