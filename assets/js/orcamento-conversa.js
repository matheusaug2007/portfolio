/* Pedido de orçamento em forma de conversa (seção #bora).
   Uma pergunta por vez, com respostas de tocar; no fim, resumo com a faixa de preço e duas saídas:
   "Me chama você" (usa o #quoteForm de sempre, enviado pelo orcamento.js) ou o WhatsApp com o resumo pronto.
   Sem JavaScript nada disto roda e o formulário antigo fica à mostra.
   O "Monte o seu site" pode começar a conversa preenchida pelo evento 'orcamento:preencher'. */
(function () {
  'use strict';
  const conta = window.OrcamentoConta;
  const caixa = document.getElementById('conversa');
  const bora = document.getElementById('bora');
  const form = document.getElementById('quoteForm');
  const pedido = document.getElementById('pedido');
  if (!conta || !caixa || !bora || !form || !pedido) return;

  const WHATS = '5544999071031';
  const fio = caixa.querySelector('.conversa-fio');
  const opcoes = caixa.querySelector('.conversa-opcoes');
  const aviso = caixa.querySelector('.conversa-aviso');
  // o botão verde grande da seção: com o resumo pronto, ele também leva o resumo
  // (é para ele que a mensagem de erro do orcamento.js manda a pessoa)
  const zapGeral = bora.querySelector('.bora-zap .zap');
  const zapOriginal = zapGeral && zapGeral.href;

  const PASSOS = [
    { chave: 'tipo', pergunta: 'Bora! Pra que é o site?', opcoes: conta.TIPOS },
    { chave: 'temSite', pergunta: 'Você já tem um site hoje?', opcoes: [{ id: 'nao', nome: 'Ainda não' }, { id: 'refazer', nome: 'Tenho, mas quero refazer' }] },
    { chave: 'recursos', pergunta: 'O que não pode faltar? Pode marcar vários.', opcoes: conta.RECURSOS, varios: true },
    { chave: 'prazo', pergunta: 'E pra quando você precisa?', opcoes: [{ id: 'urgente', nome: 'Pra ontem' }, { id: 'mes', nome: 'Este mês' }, { id: 'sem_pressa', nome: 'Sem pressa' }] },
  ];
  const RESUMO = PASSOS.length;

  const respostas = { tipo: null, temSite: null, recursos: [], prazo: null };
  let passo = 0, contato = false;
  const vistos = new Set();

  const el = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; };
  const balao = (texto, quem, novo) => el('p', 'balao ' + quem + (novo ? ' novo' : ''), texto);
  const nomeDe = (p) => (p.varios
    ? (respostas.recursos.length ? respostas.recursos.map((id) => p.opcoes.find((o) => o.id === id).nome).join(', ') : 'Só o básico')
    : p.opcoes.find((o) => o.id === respostas[p.chave]).nome);

  function botao(texto, aoClicar, classe) {
    const b = el('button', classe, texto);
    b.type = 'button';
    b.addEventListener('click', aoClicar);
    return b;
  }

  function seguir() {
    passo++;
    contato = false;
    desenhar(true);
  }

  function voltar() {
    if (contato) contato = false; else passo = Math.max(0, passo - 1);
    desenhar(true);
  }

  function textoResumo() {
    return conta.montarResumo(respostas) + ' Faixa que vi no site: ' + conta.formatarFaixa(conta.calcularFaixa(respostas)) + '.';
  }

  const linkWhats = () => 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent('Olá, Matheus! ' + textoResumo());

  function desenhar(mexeu) {
    fio.replaceChildren();
    opcoes.replaceChildren();

    // o que já foi respondido fica como conversa acima
    PASSOS.slice(0, passo).forEach((p) => fio.append(balao(p.pergunta, 'dele'), balao(nomeDe(p), 'meu')));

    if (passo < RESUMO) {
      const p = PASSOS[passo];
      fio.append(balao(p.pergunta, 'dele', mexeu));
      p.opcoes.forEach((o) => {
        if (p.varios) {
          const b = botao(o.nome, () => {
            const lista = respostas.recursos;
            const i = lista.indexOf(o.id);
            if (i < 0) lista.push(o.id); else lista.splice(i, 1);
            b.setAttribute('aria-pressed', String(i < 0));
          }, 'resposta');
          b.setAttribute('aria-pressed', String(respostas.recursos.includes(o.id)));
          opcoes.append(b);
        } else {
          opcoes.append(botao(o.nome, () => { respostas[p.chave] = o.id; seguir(); }, 'resposta' + (respostas[p.chave] === o.id ? ' escolhida' : '')));
        }
      });
      if (p.varios) opcoes.append(botao('Seguir', seguir, 'seguir'));
    } else {
      fio.append(balao('Fechou! Olha como ficou:', 'dele', mexeu && !contato));
      const cartao = el('div', 'cartao');
      cartao.append(
        el('p', 'cartao-resumo', conta.montarResumo(respostas)),
        el('p', 'cartao-faixa', conta.formatarFaixa(conta.calcularFaixa(respostas))),
        el('p', 'cartao-aviso', 'É uma estimativa. O valor final sai na nossa conversa.'),
      );
      fio.append(cartao);
      if (contato) {
        fio.append(balao('Me chama você', 'meu'), balao('Me passa seu nome e seu WhatsApp (ou e-mail) que eu te chamo.', 'dele', mexeu));
      } else {
        const zap = el('a', 'zap-resumo', 'Prefiro chamar no WhatsApp');
        zap.href = linkWhats();
        zap.target = '_blank';
        zap.rel = 'noopener noreferrer';
        zap.addEventListener('click', () => { if (window.umami) window.umami.track('orcamento whatsapp'); });
        opcoes.append(botao('Me chama você', () => { contato = true; desenhar(true); }, 'seguir'), zap);
      }
    }

    if (passo > 0 || contato) opcoes.append(botao('Voltar', voltar, 'voltar'));

    if (zapGeral) zapGeral.href = passo === RESUMO ? linkWhats() : zapOriginal;
    if (mexeu && aviso) {
      const ultimo = [...fio.querySelectorAll('.balao.dele')].pop();
      aviso.textContent = (ultimo ? ultimo.textContent : '') + (passo === RESUMO && !contato ? ' ' + conta.montarResumo(respostas) + ' ' + conta.formatarFaixa(conta.calcularFaixa(respostas)) : '');
    }

    // "Me chama você": o formulário de sempre entra na conversa, já com o resumo como pedido
    bora.classList.toggle('contato', contato);
    if (contato) {
      pedido.value = textoResumo();
      caixa.insertBefore(form, opcoes); // o "Voltar" fica embaixo do formulário
    }

    const marco = contato ? 'contato' : passo;
    if (!vistos.has(marco)) {
      vistos.add(marco);
      if (window.umami) window.umami.track('orcamento passo', { passo: marco });
    }

    if (mexeu) {
      const primeiro = contato ? form.elements.nome : opcoes.querySelector('button, a');
      if (primeiro) primeiro.focus({ preventScroll: true });
      (contato ? form : opcoes).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  // vindo do "Monte o seu site": já sabemos o tipo e os recursos; falta o prazo
  window.addEventListener('orcamento:preencher', (e) => {
    const d = e.detail || {};
    // sem tipo (tocou "Quero um assim" sem jogar): a conversa segue de onde está
    if (d.tipo) {
      respostas.tipo = conta.TIPOS.some((t) => t.id === d.tipo) ? d.tipo : 'outro';
      respostas.temSite = respostas.temSite || 'nao';
      respostas.recursos = (d.recursos || []).filter((id) => conta.RECURSOS.some((r) => r.id === id));
      respostas.prazo = null;
      passo = PASSOS.findIndex((p) => p.chave === 'prazo');
      contato = false;
    }
    bora.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => desenhar(true), 900);
  });

  caixa.hidden = false;
  bora.classList.add('com-conversa');
  desenhar(false);
})();
