/* NOVO PORTFÓLIO: "Monte o seu site" (cena #jogo).
   O visitante escolhe o negócio, toca nos blocos e nas cores, e "publica". O celular ao lado
   mostra o site se montando. No fim, o pedido vai pronto para o formulário de orçamento.
   Cada nicho tem identidade própria: moldes de bloco, paletas e estilo (classe s-<nicho> no novo.css).
   Funciona igual com ou sem o modo animado; o novo.js só ouve o evento 'site:publicado'
   para o bonequinho comemorar. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const siteEl = $('monteSite');
  if (!siteEl) return;
  const passoEl = $('montePasso'), opcoes = $('monteOpcoes'), voltar = $('monteVoltar'), seguir = $('monteSeguir'), fone = $('monteFone'), url = $('monteUrl');

  // ═══ Blocos: nome padrão do botão e ordem em que aparecem no site ═══
  const BLOCOS = { topo: 'Topo', agenda: 'Agenda', lista: 'Lista', fotos: 'Fotos', depo: 'Avaliações', mapa: 'Mapa', whats: 'WhatsApp' };
  const ORDEM = Object.keys(BLOCOS);
  const DESC = {
    topo: 'Nome, frase e o botão principal', agenda: 'O cliente marca sozinho, a qualquer hora', fotos: 'Seu trabalho falando por você',
    depo: 'Quem já foi conta como foi', mapa: 'Como chegar, com um toque', whats: 'Botão sempre à mão para chamar',
  };

  // pedacinhos que vários nichos usam
  const secao = (titulo, miolo, classe) => '<div class="b-secao' + (classe ? ' ' + classe : '') + '"><h4>' + titulo + '</h4>' + miolo + '</div>';
  const precos = (itens) => itens.map(([nome, valor, desc]) => '<div class="b-preco"><span>' + nome + (desc ? '<small>' + desc + '</small>' : '') + '</span><i></i><b>' + valor + '</b></div>').join('');
  const horas = (lista, ativa) => '<div class="b-horas">' + lista.map((h) => '<b' + (h === ativa ? ' class="ativo"' : '') + '>' + h + '</b>').join('') + '</div>';
  const mapa = (endereco) => secao('Onde estamos', '<div class="b-mapa"><i></i></div><small class="b-endereco">' + endereco + '</small>');
  const whats = (texto) => '<div class="b-whats">' + texto + '</div>';

  // ═══ Os nichos ═══
  const TIPOS = [
    {
      id: 'barbearia', nome: 'Barbearia', site: 'Barbearia do Zé', dominio: 'barbeariadoze.com.br',
      blocos: ['topo', 'agenda', 'lista', 'fotos', 'depo', 'whats'], nomes: { lista: 'Preços', fotos: 'Cortes', depo: 'Clientes' },
      resumo: 'agenda, preços e equipe', descs: { lista: 'Tabela clara, sem surpresa' },
      paletas: [
        { nome: 'Clássica', clima: 'preto e dourado, tradicional', fundo: '#15120f', tinta: '#f3ead8', cor: '#c9a54c', cor2: '#a3271f', sobre: '#15120f' },
        { nome: 'Retrô', clima: 'creme e vermelho, anos 50', fundo: '#f1e6d2', tinta: '#22190f', cor: '#a3271f', cor2: '#a3271f', sobre: '#fff' },
        { nome: 'Navalha', clima: 'preto e branco, direto', fundo: '#f4f4f2', tinta: '#111111', cor: '#111111', cor2: '#e2562b', sobre: '#fff' },
      ],
      moldes: {
        topo: () => '<div class="b-topo"><i class="bb-poste"></i><small>Desde 2015 · Centro</small><strong>Barbearia<br>do Zé</strong><span>Corte na régua, sem fila.</span><b class="b-botao">Agendar horário</b></div>',
        agenda: () => secao('Escolha o barbeiro', '<div class="bb-equipe"><span class="ativo"><i>Z</i>Zé</span><span><i>L</i>Léo</span><span><i>R</i>Rafa</span></div>' + horas(['09:00', '10:30', '14:00', '16:30'], '10:30')),
        lista: () => secao('Preços', precos([['Corte', 'R$ 35'], ['Barba', 'R$ 25'], ['Corte + barba', 'R$ 55'], ['Pigmentação', 'R$ 40']])),
        fotos: () => secao('Cortes da semana', '<div class="b-galeria b-pessoas"><i></i><i></i><i></i></div>'),
        depo: () => secao('Quem corta, volta', '<div class="bb-placar"><b>4,9</b><span>★★★★★<small>312 avaliações</small></span></div><div class="bb-recados"><div><span>“Saí outro homem. O Zé é artista.”</span><small>Carlos · cliente desde 2016</small></div><div><span>“Melhor degradê da cidade, e ainda tem café.”</span><small>Bruno · toda sexta</small></div></div>'),
        whats: () => whats('Agendar no WhatsApp'),
      },
    },
    {
      id: 'restaurante', nome: 'Restaurante', site: 'Cantina da Ana', dominio: 'cantinadaana.com.br',
      blocos: ['topo', 'lista', 'fotos', 'depo', 'mapa', 'whats'], nomes: { lista: 'Cardápio', fotos: 'Pratos', depo: 'Recados' },
      resumo: 'cardápio, pratos e pedidos', descs: { lista: 'Pratos com descrição e preço' },
      paletas: [
        { nome: 'Trattoria', clima: 'xadrez vermelho de cantina', fundo: '#fbf5ea', tinta: '#2e1a12', cor: '#a4161a', cor2: '#3a5a40', sobre: '#fff' },
        { nome: 'Bistrô', clima: 'escuro e aconchegante', fundo: '#1d1a17', tinta: '#f4ece1', cor: '#d9a35f', cor2: '#7b8b5a', sobre: '#1d1a17' },
        { nome: 'Horta', clima: 'verde, fresco e leve', fundo: '#f3f6ec', tinta: '#1f2a18', cor: '#4f7a12', cor2: '#d08c1b', sobre: '#fff' },
      ],
      moldes: {
        topo: () => '<div class="b-topo"><div class="re-prato"><i></i></div><small>Cozinha de família · 1987</small><strong>Cantina <em>da Ana</em></strong><b class="b-botao">Ver cardápio</b></div>',
        lista: () => secao('Cardápio', '<b class="b-tag">Prato do dia</b>' + precos([['Lasanha da vó', '42', 'bolonhesa e quatro queijos'], ['Risoto de cogumelos', '38', 'arbóreo, parmesão e salsa'], ['Pudim de leite', '14', 'receita da casa']])),
        fotos: () => secao('Da nossa cozinha', '<div class="b-galeria re-pratos"><i></i><i></i><i></i></div>'),
        depo: () => secao('Deixaram pra gente', '<div class="re-bilhete"><span>Ana, a lasanha tem gosto de domingo na casa da vó. Voltamos sábado!</span><small>Marina e Pedro, mesa 7</small></div><small class="re-selo">4,8 ★ · 540 avaliações</small>'),
        mapa: () => mapa('Av. Brasil, 88 · aberto até 23h'),
        whats: () => whats('Pedir pelo WhatsApp'),
      },
    },
    {
      id: 'loja', nome: 'Loja', site: 'Loja Bela', dominio: 'lojabela.com.br',
      blocos: ['topo', 'lista', 'fotos', 'depo', 'whats'], nomes: { lista: 'Produtos', fotos: 'Lookbook' },
      resumo: 'vitrine, produtos e tamanhos', descs: { lista: 'Os mais vendidos em destaque', fotos: 'Looks montados para inspirar' },
      paletas: [
        { nome: 'Nude', clima: 'tons de pele, elegante', fundo: '#f6efe9', tinta: '#2a2421', cor: '#2a2421', cor2: '#dcbca8', sobre: '#fff' },
        { nome: 'Pop', clima: 'rosa e amarelo, divertido', fundo: '#ffffff', tinta: '#121212', cor: '#ff3d7f', cor2: '#ffe14d', sobre: '#fff' },
        { nome: 'Sálvia', clima: 'verde suave, natural', fundo: '#eef2ec', tinta: '#1c2a22', cor: '#1f4d3a', cor2: '#bccfae', sobre: '#fff' },
      ],
      moldes: {
        topo: () => '<div class="b-topo"><div class="lo-aviso">Frete grátis acima de R$ 199</div><strong>LOJA BELA</strong><div class="lo-vitrine"><i></i><span>Nova<br>coleção</span><b class="b-botao">Comprar</b></div></div>',
        lista: () => secao('Mais vendidos', '<div class="lo-produtos"><div><i></i><span>Vestido Lia</span><b>R$ 129</b></div><div><i></i><span>Bolsa Clara</span><b>R$ 89</b></div><div><i></i><span>Tênis Leve</span><b>R$ 199</b></div><div><i></i><span>Saia Duna</span><b>R$ 99</b></div></div>'),
        fotos: () => secao('Lookbook', '<div class="b-galeria b-pessoas lo-look"><i></i><i></i><i></i></div>'),
        depo: () => secao('Avaliações', '<div class="lo-resumo"><b>4,9</b><span>★★★★★</span><small>1.204 avaliações</small></div><div class="lo-ajuste"><small>Como veste</small><div><i></i></div><span><small>pequeno</small><small>ideal</small><small>grande</small></span></div><div class="lo-review"><b>★★★★★ Vestido Lia</b><span>Chegou em dois dias e serviu certinho!</span><small>Juliana R. · compra verificada</small></div>'),
        whats: () => whats('Comprar pelo WhatsApp'),
      },
    },
    {
      id: 'clinica', nome: 'Clínica', site: 'Ana Lima Odontologia', dominio: 'analimaodonto.com.br',
      blocos: ['topo', 'agenda', 'lista', 'depo', 'mapa', 'whats'], nomes: { lista: 'Tratamentos', depo: 'Pacientes' },
      resumo: 'consultas, tratamentos e confiança', descs: { lista: 'O que você faz, num olhar' },
      paletas: [
        { nome: 'Menta', clima: 'verde fresco e calmo', fundo: '#f3f8f6', tinta: '#0e2a2a', cor: '#0f766e', cor2: '#c9ece1', sobre: '#fff' },
        { nome: 'Celeste', clima: 'azul limpo e confiável', fundo: '#ffffff', tinta: '#0b1f3a', cor: '#2454e6', cor2: '#dbe5ff', sobre: '#fff' },
        { nome: 'Pêssego', clima: 'quente e acolhedor', fundo: '#fff7f1', tinta: '#3a1f14', cor: '#d9572f', cor2: '#ffd8c2', sobre: '#fff' },
      ],
      moldes: {
        topo: () => '<div class="b-topo"><div class="cl-marca"><b>ana lima<i>.</i></b><small>odonto</small><span></span></div><div class="cl-sorriso"><div class="cl-boca"><div class="cl-dentes">' + '<i></i>'.repeat(6) + '</div><div class="cl-dentes cl-claros">' + '<i></i>'.repeat(6) + '</div><i class="cl-linha"></i></div><b class="cl-chip antes">antes</b><b class="cl-chip depois">depois</b></div><strong>Sorrir <em>sem medo.</em></strong><b class="b-botao">Marcar avaliação</b></div>',
        agenda: () => secao('Agende online', '<div class="cl-dias"><span>seg<b>12</b></span><span class="ativo">ter<b>13</b></span><span>qua<b>14</b></span><span>qui<b>15</b></span></div>' + horas(['08:30', '10:00', '15:30'], '10:00')),
        lista: () => secao('Tratamentos', '<div class="cl-tags"><b class="um">Clareamento</b><b>Limpeza</b><b class="dois">Aparelho invisível</b><b>Implante</b><b>Lentes</b></div>'),
        depo: () => secao('Pacientes', '<div class="cl-depo"><span>Perdi o medo de dentista.</span><div class="cl-rostos"><i>P</i><i>M</i><i>J</i><small><b>4,9</b> · 800 sorrisos</small></div></div>'),
        mapa: () => mapa('Rua XV, 300 · sala 12'),
        whats: () => whats('Marcar pelo WhatsApp'),
      },
    },
  ];

  let tipo = null, paleta = null, passo = 0, timer = 0;
  const escolhidos = new Set();
  const nomeBloco = (b) => (tipo.nomes && tipo.nomes[b]) || BLOCOS[b];
  const descBloco = (b) => (tipo.descs && tipo.descs[b]) || DESC[b] || '';

  // ═══ O site dentro do celular ═══
  function pintarSite(novo) {
    const p = paleta || { fundo: '#ffffff', tinta: '#1a1712', cor: '#1a1712', cor2: '#e4ded3', sobre: '#fff' };
    ['fundo', 'tinta', 'cor', 'cor2', 'sobre'].forEach((k) => fone.style.setProperty('--s-' + k, p[k]));
    fone.className = 'monte-fone' + (tipo ? ' s-' + tipo.id : '') + (passo === 4 ? ' no-ar' : '');
    if (!tipo || !escolhidos.size) {
      siteEl.innerHTML = '<div class="monte-vazio">' + (tipo ? 'Toque nos blocos para montar' : 'Seu site aparece aqui') + '</div>';
      return;
    }
    const partes = ORDEM.filter((b) => escolhidos.has(b) && b !== 'whats').map((b) => tipo.moldes[b]().replace('class="', 'data-bloco="' + b + '" class="'));
    partes.push('<div class="b-rodape">© 2026 ' + tipo.site + ' · site por Matheus Augusto</div>');
    if (escolhidos.has('whats')) partes.push(tipo.moldes.whats().replace('class="', 'data-bloco="whats" class="'));
    siteEl.innerHTML = partes.join('');
    const el = novo && siteEl.querySelector('[data-bloco="' + novo + '"]');
    if (el) { // o bloco novo entra pulando e o celular rola até ele
      el.classList.add('entra');
      if (novo !== 'whats') siteEl.scrollTo({ top: Math.max(0, el.offsetTop - siteEl.clientHeight / 4), behavior: 'smooth' });
    }
  }

  // ═══ Passos ═══
  function botao(texto, pressionado, aoClicar, classe, apoio) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    if (apoio) { b.textContent = ''; b.append(Object.assign(document.createElement('b'), { textContent: texto }), Object.assign(document.createElement('small'), { textContent: apoio })); b.setAttribute('aria-label', texto + ': ' + apoio); }
    if (pressionado !== null) b.setAttribute('aria-pressed', String(pressionado));
    if (classe) b.className = classe;
    b.addEventListener('click', aoClicar);
    return b;
  }

  function mostrar() {
    clearTimeout(timer);
    opcoes.replaceChildren();
    opcoes.classList.toggle('nichos', passo === 0);
    voltar.hidden = passo === 0 || passo >= 3;
    seguir.hidden = passo === 0 || passo >= 3;
    fone.classList.toggle('no-ar', passo === 4);

    if (passo === 0) {
      passoEl.innerHTML = 'Qual é o negócio?<small>Passo 1 de 3</small>';
      TIPOS.forEach((t) => {
        const b = botao(t.nome, tipo === t, () => {
          if (tipo !== t) { tipo = t; paleta = t.paletas[0]; escolhidos.clear(); escolhidos.add('topo'); }
          url.textContent = t.dominio;
          passo = 1; mostrar(); pintarSite('topo');
        }, 'nicho', t.resumo);
        b.prepend(Object.assign(document.createElement('i'), { className: 'arte arte-' + t.id })); // desenhinho do negócio (no novo.css)
        opcoes.append(b);
      });
    } else if (passo === 1) {
      passoEl.innerHTML = 'Toque nos blocos<small>Passo 2 de 3: monte do seu jeito</small>';
      tipo.blocos.forEach((b) => opcoes.append(botao(nomeBloco(b), escolhidos.has(b), (e) => {
        const tem = escolhidos.has(b);
        if (tem) escolhidos.delete(b); else escolhidos.add(b);
        e.currentTarget.setAttribute('aria-pressed', String(!tem));
        seguir.disabled = escolhidos.size < 2;
        pintarSite(tem ? null : b);
      }, null, descBloco(b))));
      seguir.textContent = 'Cores';
      seguir.disabled = escolhidos.size < 2;
    } else if (passo === 2) {
      passoEl.innerHTML = 'Escolha o estilo<small>Passo 3 de 3: paletas feitas para ' + tipo.nome.toLowerCase() + '</small>';
      tipo.paletas.forEach((p) => {
        const b = botao(p.nome, paleta === p, () => {
          paleta = p;
          opcoes.querySelectorAll('.cor').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          pintarSite();
          siteEl.scrollTo({ top: 0, behavior: 'smooth' }); // o topo é onde o estilo mais aparece
        }, 'cor', p.clima);
        b.style.setProperty('--c1', p.cor);
        b.style.setProperty('--c2', p.fundo);
        b.style.setProperty('--c3', p.cor2);
        opcoes.append(b);
      });
      seguir.textContent = 'Publicar';
      seguir.disabled = false;
    } else if (passo === 3) { // "publicando": o endereço vai sendo digitado
      passoEl.innerHTML = 'Publicando…<small>Colocando o site no ar</small>';
      const barra = document.createElement('div');
      barra.className = 'monte-barra';
      barra.innerHTML = '<i></i>';
      opcoes.append(barra);
      let n = 0;
      const digitar = () => {
        url.textContent = tipo.dominio.slice(0, ++n);
        timer = n < tipo.dominio.length ? setTimeout(digitar, 1300 / tipo.dominio.length) : setTimeout(() => { passo = 4; mostrar(); }, 350);
      };
      digitar();
    } else {
      passoEl.innerHTML = 'No ar!<small>' + tipo.site + ' está pronto. Quer um de verdade?</small>';
      opcoes.append(
        botao('Quero esse de verdade', null, pedir, 'principal'),
        botao('Montar outro', null, () => { tipo = null; paleta = null; escolhidos.clear(); url.textContent = 'seusite.com.br'; passo = 0; mostrar(); pintarSite(); }),
      );
      // um passeio pelo site pronto: desce até o fim e volta
      siteEl.scrollTo({ top: 0 });
      timer = setTimeout(() => {
        siteEl.scrollTo({ top: siteEl.scrollHeight, behavior: 'smooth' });
        timer = setTimeout(() => siteEl.scrollTo({ top: 0, behavior: 'smooth' }), 1800);
      }, 500);
      window.dispatchEvent(new Event('site:publicado'));
    }
  }

  voltar.addEventListener('click', () => { passo = Math.max(0, passo - 1); mostrar(); });
  seguir.addEventListener('click', () => { if (!seguir.disabled) { passo++; mostrar(); } });

  // ═══ Do brinquedo ao pedido: começa a conversa do orçamento já preenchida ═══
  // (orcamento-conversa.js). Se ela não estiver na página, preenche "Sua ideia" e leva ao formulário.
  function pedir() {
    const pedido = $('pedido');
    if (pedido && tipo) {
      const lista = ORDEM.filter((b) => escolhidos.has(b)).map((b) => (b === 'whats' ? 'WhatsApp' : nomeBloco(b).toLowerCase()));
      pedido.value = 'Quero um site para ' + tipo.nome.toLowerCase() + ' com ' + lista.slice(0, -1).join(', ') + (lista.length > 1 ? ' e ' : '') + lista.slice(-1) + '. Estilo: ' + paleta.nome.toLowerCase() + '.';
    }
    if ($('bora').classList.contains('com-conversa')) {
      const recursos = tipo ? ORDEM.filter((b) => b !== 'topo' && escolhidos.has(b)) : [];
      window.dispatchEvent(new CustomEvent('orcamento:preencher', { detail: { tipo: tipo ? tipo.id : null, recursos } }));
      return;
    }
    $('bora').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => { const nome = document.querySelector('#quoteForm [name="nome"]'); if (nome && !nome.value) nome.focus({ preventScroll: true }); }, 1100);
  }
  $('monteQuero').addEventListener('click', pedir);

  mostrar();
  pintarSite();
})();
