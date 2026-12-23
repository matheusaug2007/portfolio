/* NOVO PORTFÓLIO: a viagem pela rolagem.
   T é a posição da rolagem, medida em "telas" (1 = uma altura de tela). Cada cena tem um
   começo na lista CENAS e uma função que desenha seus elementos para aquele momento.
   A rolagem é a normal do navegador; só o desenho persegue a posição com suavidade. */
(function () {
  'use strict';
  const html = document.documentElement;
  const $ = (id) => document.getElementById(id);

  // ═══ Horário: o clima da página ═══
  // No modo animado a página nasce na noite (novo-antes.js) e o horário de verdade fica em horaReal.
  const HORAS = ['manha', 'tarde', 'entardecer', 'noite'];
  let horaEscolhida = html.dataset.horaReal || html.dataset.hora, escolheu = false;
  $('mudarHora').addEventListener('click', () => {
    horaEscolhida = HORAS[(HORAS.indexOf(html.dataset.hora) + 1) % HORAS.length];
    escolheu = true;
    html.dataset.hora = horaEscolhida;
  });

  if (!html.classList.contains('anima')) return; // versão parada: nada mais a fazer

  // ═══ Contas ═══
  const lim = (v) => Math.min(1, Math.max(0, v));
  const faixa = (v, a, b) => lim((v - a) / (b - a));
  const mix = (a, b, t) => a + (b - a) * t;
  const sai = (t) => 1 - Math.pow(1 - t, 3);                                       // chega freando
  const mola = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);      // passa um pouco e volta
  const vaivem = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // ═══ Cenas: onde cada uma começa (em telas), onde o menu pousa e o que o bonequinho diz ═══
  const CENAS = [
    { id: 'abertura', fala: 'oi! desce aí.' },
    { id: 'frase', fala: '' },
    { id: 'senna', pouso: 1.15, fala: 'esse nasceu na faculdade!' },
    { id: 'gestao', pouso: 1.05, fala: 'tudo no lugar!' },
    { id: 'ore', pouso: 1.05, fala: 'feito pra minha igreja.' },
    { id: 'convite', pouso: 1.2, fala: 'abre, abre!' },
    { id: 'jogo', pouso: 1.05, fala: 'monta aí, eu publico!' },
    { id: 'eu', pouso: 1, fala: 'sou eu, sem desenho.' },
  ];
  // o vídeo da abertura ocupa as primeiras telas; nos últimos 9% dele ele some em cima da abertura de verdade.
  // EMENDA tem que cair onde os dois vídeos já estão parados no quadro final: o deitado para em 7,6 s
  // dos 8,5 s (89,5%), o em pé em 7,0 s. Os reais entram em EMENDA - 1,5% (89,5%), já com tudo parado.
  const VIDEO = 2.2, EMENDA = .91;
  // começo de cada cena (e o fim da viagem), contando o vídeo antes delas.
  // No celular cada projeto tem dois tempos (o nome, depois o aparelho), então dura mais.
  const TEMPO = {
    deitado: [0, .5, 2, 3.5, 5, 6.5, 8.1, 9.7, 10.8].map((t) => t + VIDEO),
    celular: [0, .5, 2, 4.25, 6.3, 8.35, 10.3, 12.25, 13.35].map((t) => t + VIDEO),
  };
  const ATRASO = .65; // quanto o aparelho espera o nome, no celular
  let FIM = TEMPO.deitado[CENAS.length];
  CENAS.forEach((c, i) => { c.ini = TEMPO.deitado[i]; c.el = $(c.id); c.dentro = c.el.querySelector('.dentro'); });
  const cena = Object.fromEntries(CENAS.map((c) => [c.id, c]));
  const viagem = $('viagem');
  const letras = [...document.querySelectorAll('#nome b')];
  const palavras = [...document.querySelectorAll('.frase-texto b')];

  const onda = $('onda');
  onda.replaceChildren(...[...onda.textContent].map((l) => Object.assign(document.createElement('span'), { textContent: l })));
  const ondaLetras = [...onda.children];

  // Gestão Wave: a tela vira fatias desalinhadas
  const FATIAS = 7;
  const telaGestao = document.querySelector('#gestao .tela');
  const fatias = Array.from({ length: FATIAS }, (_, i) => {
    const f = document.createElement('div');
    f.className = 'fatia';
    f.style.top = (i * 100) / FATIAS + '%';
    f.style.height = 'calc(' + 100 / FATIAS + '% + 1px)';
    const foto = telaGestao.querySelector('picture').cloneNode(true);
    foto.querySelector('img').alt = '';
    f.append(foto);
    return f;
  });
  telaGestao.append(...fatias);
  telaGestao.classList.add('fatiada');

  // Eu: a foto em 12 peças
  const foto = $('foto');
  const ORDEM = [4, 0, 7, 2, 10, 5, 1, 8, 3, 11, 6, 9];
  const pecas = ORDEM.map((vez, i) => {
    const c = i % 3, l = Math.floor(i / 3), p = document.createElement('div');
    p.className = 'peca';
    p.style.cssText = 'left:' + (c * 100) / 3 + '%;top:' + l * 25 + '%;width:calc(' + 100 / 3 + '% + 1px);height:calc(25% + 1px);background-position:' + c * 50 + '% ' + (l * 100) / 3 + '%;border-radius:'
      + [i === 0, i === 2, i === 11, i === 9].map((q) => (q ? '20px' : '0')).join(' ');
    const ang = i * 2.4;
    return { el: p, vez, x: Math.cos(ang), y: Math.sin(ang), r: ((i % 5) - 2) * 34 };
  });
  foto.append(...pecas.map((p) => p.el));
  foto.classList.add('montada');

  // ═══ Medidas (refeitas quando a tela ou a fonte muda) ═══
  let W, H, tela, sol, peNome, deitado, retrato;
  const alturas = {};
  const regua = document.createElement('div');
  regua.style.cssText = 'position:fixed;top:0;width:0;height:100svh;visibility:hidden';
  document.body.append(regua);

  function medir() {
    W = html.clientWidth;
    H = window.innerHeight;
    tela = regua.offsetHeight;
    deitado = W > 820 && W > tela;
    const tempo = TEMPO[deitado ? 'deitado' : 'celular'];
    CENAS.forEach((c, i) => { c.ini = tempo[i]; });
    FIM = tempo[CENAS.length];
    viagem.style.height = 'calc(' + FIM * tela + 'px + 100lvh)';
    const somar = (el) => { let x = 0, y = 0; while (el && el.id !== 'palco') { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x, y }; };
    const f = somar(foto);
    retrato = { direita: f.x + foto.offsetWidth, pe: f.y + foto.offsetHeight };
    const s = somar($('solLugar')), r = $('solLugar').offsetWidth / 2;
    sol = { x: s.x + r, y: s.y + r, r };
    peNome = somar($('nome')).y + $('nome').offsetHeight;
    for (const id of ['gestao', 'ore']) {
      const t = cena[id].el.querySelector('.tela');
      alturas[id] = { tela: t.clientHeight, img: t.querySelector('img').offsetHeight };
    }
  }

  // ═══ Desenho de cada cena (q = telas desde que ela começou) ═══
  const por = (el, transform, opacity) => { el.style.transform = transform; if (opacity !== undefined) el.style.opacity = opacity; };

  function textos(c, q, a) {
    c.titulos = c.titulos || [...c.el.querySelectorAll('.titulo b')];
    c.sobem = c.sobem || [...c.el.querySelectorAll('.sobe')];
    c.titulos.forEach((b, i) => { const t = sai(faixa(q, a + i * .1, a + .4 + i * .1)); por(b, 'translateY(' + (1 - t) * 115 + '%) rotate(' + (1 - t) * 7 + 'deg)'); });
    const t0 = c.titulos[0].parentNode.parentNode, nomeGrande = !deitado && c.id !== 'eu';
    t0.style.transform = '';
    if (nomeGrande) {
      const k = vaivem(faixa(q, .72, 1)), [frase, botao, ...junto] = c.sobem; // junto: o selo "no ar", que vai com o botão
      const p = sai(faixa(q, .3, .55)), bt = sai(faixa(q, 1.05, 1.3));
      t0.style.transform = 'translateY(' + (1 - k) * 14 + 'svh) scale(' + mix(1, .44, k) + ')';
      por(frase, 'translateY(' + ((1 - p) * 40 - k * 90) + 'px)', p * (1 - faixa(q, .7, .85)));
      por(botao, 'translateY(' + (1 - bt) * 110 + 'px)', bt);
      junto.forEach((el) => por(el, botao.style.transform, bt));
      return;
    }
    c.sobem.forEach((b, i) => { const t = sai(faixa(q, a + .25 + i * .09, a + .55 + i * .09)); por(b, 'translateY(' + (1 - t) * 40 + 'px)', t); });
  }
  const aparelho = (q) => (deitado ? q : q - ATRASO);
  const rolarTela = (id, q, a, b, quanto) => -vaivem(faixa(q, a, b)) * Math.min(quanto * alturas[id].tela, alturas[id].img - alturas[id].tela);

  const ENTRADAS = { // recorte com que cada cena cobre a anterior
    senna: (t) => 'circle(' + sai(t) * 125 + '% at ' + (deitado ? '74% 100%' : '50% 100%') + ')',
    gestao: (t) => { // persianas subindo
      const n = 6, p = ['0% 100%'];
      for (let i = 0; i < n; i++) {
        const y = 100 - sai(faixa(t, i * .09, .55 + i * .09)) * 100;
        p.push((i * 100) / n + '% ' + y + '%', ((i + 1) * 100) / n + '% ' + y + '%');
      }
      return 'polygon(' + p.join(',') + ',100% 100%)';
    },
    ore: (t) => 'circle(' + sai(t) * 125 + '% at ' + (deitado ? '72% 52%' : '50% 55%') + ')',
    convite: (t) => { // aba de envelope descendo
      const ponta = sai(faixa(t, 0, .75)) * 135, lado = sai(faixa(t, .2, 1)) * 101;
      return 'polygon(0% 0%,100% 0%,100% ' + lado + '%,50% ' + Math.max(ponta, lado) + '%,0% ' + lado + '%)';
    },
    jogo: (t) => 'circle(' + sai(t) * 125 + '% at ' + (deitado ? '30% 58%' : '50% 60%') + ')',
    eu: (t) => 'circle(' + sai(t) * 130 + '% at 50% 104%)', // o sol nasce de novo
  };

  const DESENHO = {
    // a abertura já nasce montada (o vídeo termina nela); as letras só caem quando a pessoa rola
    abertura(q) {
      letras.forEach((b, i) => {
        const c = Math.pow(faixa(q, .06 + ((i * 3) % 7) * .035, .75), 2);
        por(b, 'translateY(' + c * 95 + 'svh) rotate(' + c * (i % 2 ? 48 : -38) + 'deg)');
      });
    },
    // q conta do começo da frase; o sol (o ponto do nome) começa a crescer meia tela antes, ainda na abertura
    frase(q) {
      const e = faixa(q, -.36, .45), t = vaivem(e);
      const x = mix(sol.x, W / 2, t), y = mix(sol.y, tela / 2, t);
      cena.frase.el.style.clipPath = 'circle(' + mix(sol.r, Math.hypot(W, H) * .75, e * t) + 'px at ' + x + 'px ' + y + 'px)';
      palavras.forEach((b, i) => {
        const p = mola(faixa(q, .12 + i * .07, .52 + i * .07));
        por(b, 'translateY(' + (1 - p) * 90 + '%) rotate(' + (1 - p) * (i % 2 ? 12 : -12) + 'deg)', faixa(q, .12 + i * .07, .3 + i * .07));
      });
      if (q > .1) ondaLetras.forEach((l, i) => {
        const v = (Math.sin(q * 8 - i * .62) + 1) / 2;
        l.style.fontVariationSettings = "'wght' " + Math.round(260 + v * 540) + ", 'wdth' " + Math.round(76 + v * 22);
      });
    },
    senna(q, c) {
      textos(c, q, deitado ? .2 : .1);
      q = aparelho(q);
      const [esq, dir, frente] = c.el.querySelectorAll('.fone');
      const t = sai(faixa(q, .12, .75)), l = mola(faixa(q, .62, 1.1)), gira = faixa(q, .3, 2) * 10 - 5;
      if (!deitado) { // um celular por vez, passando para o lado
        const passo = vaivem(faixa(q, .85, 1.05)) + vaivem(faixa(q, 1.25, 1.45));
        [frente, esq, dir].forEach((f, i) => {
          const s = i - passo;
          por(f, 'translateX(' + s * W * .84 + 'px) rotate(' + s * 7 + 'deg)' + (i ? '' : ' translateY(' + (1 - t) * 135 + '%) rotateX(' + (1 - t) * 70 + 'deg)'), Math.abs(s) < 1.2 ? 1 : 0);
        });
        return;
      }
      por(frente, 'translateY(' + (1 - t) * 70 + '%) rotateX(' + (1 - t) * 78 + 'deg) rotateY(' + gira + 'deg) scale(' + mix(.7, 1, t) + ')');
      por(esq, 'translateX(' + -62 * l + '%) rotate(' + -9 * l + 'deg) scale(' + mix(.8, 1, l) + ')', faixa(q, .6, .68));
      por(dir, 'translateX(' + 62 * l + '%) rotate(' + 9 * l + 'deg) scale(' + mix(.8, 1, l) + ')', faixa(q, .6, .68));
    },
    gestao(q, c) {
      textos(c, q, deitado ? .2 : .1);
      q = aparelho(q);
      const t = sai(faixa(q, .1, .5));
      por(c.el.querySelector('.janela'), 'translateY(' + (1 - t) * (deitado ? 60 : 95) + 'svh) rotate(' + (1 - t) * -8 + 'deg)');
      const y = rolarTela('gestao', q, deitado ? .95 : .88, deitado ? 1.6 : 1.38, 1.15);
      fatias.forEach((f, i) => {
        const a = 1 - vaivem(faixa(q, .42 + ((i * 3) % FATIAS) * .035, .78 + ((i * 3) % FATIAS) * .035));
        por(f, 'translateX(' + a * (i % 2 ? 1 : -1) * (22 + ((i * 5) % 4) * 14) + '%)');
        f.firstChild.style.transform = 'translateY(' + (y - (i * alturas.gestao.tela) / FATIAS) + 'px)';
      });
    },
    ore(q, c) {
      textos(c, q, deitado ? .2 : .1);
      q = aparelho(q);
      const t = sai(faixa(q, .15, .8));
      const j = c.el.querySelector('.janela');
      por(j, 'scale(' + mix(.55, 1, t) + ')');
      j.style.clipPath = t < 1 ? 'circle(' + t * 75 + '%)' : 'none';
      c.el.querySelectorAll('.aneis i').forEach((a, i) => { const p = faixa(q, .1 + i * .16, .95 + i * .16); por(a, 'scale(' + mix(.3, 3.4, sai(p)) + ')', p > 0 ? (1 - p) * .55 : 0); });
      por(c.el.querySelector('.tela picture'), 'translateY(' + rolarTela('ore', q, deitado ? .9 : .85, deitado ? 1.6 : 1.38, 1.1) + 'px)');
    },
    convite(q, c) {
      textos(c, q, deitado ? .25 : .1);
      q = aparelho(q);
      const f = c.el.querySelector('.fone'), t = faixa(q, .12, .85);
      f.style.transformOrigin = '50% -30%'; // balança como pendurado
      por(f, 'translateY(' + (1 - sai(faixa(q, .1, .5))) * -105 + 'svh) rotate(' + Math.sin(t * 11) * (1 - t) * 16 + 'deg)');
      const [abrindo, aberto] = f.querySelectorAll('.extra');
      abrindo.style.opacity = faixa(q, .72, .82);
      aberto.style.opacity = faixa(q, 1, 1.12);
    },
    jogo(q, c) {
      textos(c, q, deitado ? .2 : .1);
      q = aparelho(q);
      const t = sai(faixa(q, .12, .6));
      por(c.el.querySelector('.janela'), 'translateY(' + (1 - t) * 70 + 'svh) rotate(' + (1 - t) * 6 + 'deg)');
    },
    eu(q, c) {
      textos(c, q, .5);
      pecas.forEach((p) => {
        const a = .12 + p.vez * .035, t = mola(faixa(q, a, a + .42)), f = 1 - t;
        por(p.el, 'translate(' + p.x * f * 46 + 'vw,' + p.y * f * 46 + 'svh) rotate(' + p.r * f + 'deg)', faixa(q, a, a + .12));
      });
    },
  };

  function desenhar(T) {
    CENAS.forEach((c, i) => {
      const prox = CENAS[i + 1];
      const some = c.id === 'abertura' ? prox.ini + .5 : prox ? prox.ini + .62 : Infinity;
      const aparece = c.id === 'abertura' || c.id === 'frase' || T > c.ini;
      const ver = aparece && T < some;
      if (c.ver !== ver) { c.ver = ver; c.el.style.visibility = ver ? 'visible' : 'hidden'; }
      if (!ver) return;
      if (ENTRADAS[c.id]) {
        const t = faixa(T, c.ini, c.ini + .6);
        c.el.style.clipPath = t < 1 ? ENTRADAS[c.id](t) : 'none';
      }
      DESENHO[c.id](T - c.ini, c);
      // quem está saindo recua enquanto a próxima cobre
      if (prox && i > 0) { const s = faixa(T, prox.ini, prox.ini + .6); c.dentro.style.transform = s ? 'translateY(' + s * -12 + 'svh) scale(' + (1 - s * .06) + ')' : 'none'; }
    });
  }

  // ═══ Bonequinho: tem um lugar em cada cena e vai até lá pulando ═══
  const boneco = $('boneco'), figura = boneco.firstElementChild, fala = $('fala'), vaga = $('boraBoneco');
  const b = { x: 0, y: 0, h: 0, vx: 0, pronto: false };
  let atual = null, calar = 0;

  // Roupas: cenas em que ele se troca (nome do arquivo em imagens/novo/). Nas outras, a do dia a dia.
  const ROUPAS = { convite: 'bonequinho-festa' };
  Object.values(ROUPAS).forEach((n) => { new Image().src = 'imagens/novo/' + n + '.webp'; });
  figura.addEventListener('load', () => acordar());
  let roupa = 'bonequinho', passoTroca = 0, fimTroca = 0;
  function vestir(nome) {
    if (nome === roupa) return;
    roupa = nome;
    clearTimeout(passoTroca);
    clearTimeout(fimTroca);
    boneco.classList.remove('troca');
    passoTroca = setTimeout(() => { // espera ele chegar, gira e troca no meio do giro
      boneco.classList.add('troca');
      passoTroca = setTimeout(() => { figura.src = 'imagens/novo/' + roupa + '.webp'; }, 250);
      fimTroca = setTimeout(() => boneco.classList.remove('troca'), 500);
    }, 300);
  }

  function lugar(T, rolado) {
    if (rolado > FIM * tela + tela * .3) { // no contato ele fica preso ao lugar dele na página
      const r = vaga.getBoundingClientRect();
      return { id: 'bora', x: r.left + r.width / 2, y: r.bottom + 2, h: r.height, preso: true };
    }
    // durante o vídeo (ou num quique da rolagem acima do topo) nenhuma cena começou: fica na abertura
    const c = CENAS.filter((k, i) => T >= k.ini + (i > 1 ? .22 : 0)).pop() || CENAS[0];
    const subir = c.id === 'eu' ? Math.max(0, rolado - FIM * tela) : 0;
    const base = tela * .985 - subir;
    // embaixo do nome, à direita. Medido pela janela inteira (com a barra de rolagem), como o vídeo da abertura
    if (c.id === 'abertura') return { id: 'abertura', x: window.innerWidth * (deitado ? .865 : .71), y: base, h: Math.min(base - peNome - 22, tela * .5) };
    if (c.id === 'frase') return { id: 'frase', x: W * (deitado ? .85 : .8), y: base, h: tela * (deitado ? .6 : .27) };
    const esquerda = c.id === 'gestao' || c.id === 'convite';
    if (deitado) return { id: c.id, x: W * (esquerda ? .075 : .925), y: base, h: tela * .36 };
    if (c.id === 'eu') return { id: 'eu', x: (W + retrato.direita) / 2, y: retrato.pe - subir, h: Math.min(tela * .25, (W - retrato.direita) * 1.6) }; // ao lado da foto
    // no celular ele aparece com o nome e desce quando o aparelho chega
    const h = tela * .3;
    return { id: c.id, x: W * (esquerda ? .24 : .76), y: T - c.ini > .7 ? tela + h * 1.1 : base, h };
  }

  function falar(texto, ficar) {
    clearTimeout(calar);
    fala.classList.remove('ver');
    if (!texto) return;
    calar = setTimeout(() => {
      fala.textContent = texto;
      fala.classList.add('ver');
      acordar();
      if (!ficar) calar = setTimeout(() => fala.classList.remove('ver'), 2600);
    }, 260);
  }

  function moverBoneco(T, rolado, dt, agora) {
    const a = lugar(T, rolado);
    if (a.id !== atual) {
      atual = a.id;
      // quem quiser saber qual cena está à vista (visitas.js, whatsapp-contexto.js) escuta este aviso
      window.dispatchEvent(new CustomEvent('cena:mudou', { detail: { id: a.id } }));
      vestir(ROUPAS[a.id] || 'bonequinho');
      falar(a.id === 'bora' ? 'conta pra mim!' : cena[a.id].fala, a.id === 'abertura' || a.id === 'bora');
      b.desde = agora;
    }
    const k = b.pronto ? 1 - Math.exp(-dt * 7) : 1;
    const colado = a.preso && agora - b.desde > 900; // já chegou no contato: acompanha a página sem atraso
    const antes = b.x;
    b.x = mix(b.x, a.x, k);
    b.y = colado ? a.y : mix(b.y, a.y, k);
    b.h = mix(b.h, a.h, k);
    b.vx = mix(b.vx, b.pronto ? (b.x - antes) / Math.max(dt, .004) / W : 0, .25);
    b.pronto = true;
    const passo = Math.min(1, Math.abs(a.x - b.x) / (W * .12));
    const pulo = Math.abs(Math.sin(agora / 105)) * passo * b.h * .13;
    boneco.style.setProperty('--sombra', 1 - passo);
    const larg = (b.h * figura.naturalWidth) / (figura.naturalHeight || 1);
    const y = b.y - pulo;
    const tomba = Math.max(-14, Math.min(14, b.vx * 16));
    boneco.style.opacity = figura.complete ? reais : 0; // durante o vídeo ele fica escondido (já está dentro do vídeo)
    boneco.style.transform = 'translate(' + b.x + 'px,' + y + 'px) rotate(' + tomba + 'deg) scale(' + b.h / 600 + ') translate(-50%,-100%)';
    const fw = fala.offsetWidth, emCima = a.id === 'eu'; // ao lado da foto, o balão fica sobre a cabeça
    const fx = emCima ? b.x - fw / 2 : b.x > W * .45 ? b.x - larg * .42 - fw : b.x + larg * .42;
    fala.style.transform = 'translate(' + Math.max(10, Math.min(W - fw - 10, fx)) + 'px,' + (y - b.h * .98 - (emCima ? fala.offsetHeight + 12 : 0)) + 'px)';
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.h - b.h) > .4 || Math.abs(b.vx) > .002 || (a.preso && !colado);
  }

  // ═══ Vídeo da abertura: a rolagem passa o vídeo (ele nunca toca sozinho) ═══
  // Um vídeo por formato de janela: deitada (largura ≥ altura) ou em pé. Só o do formato atual é baixado;
  // se a janela muda de formato (girar o celular, redimensionar), troca o vídeo e mantém o ponto da rolagem.
  // Sem vídeo (economia de dados, erro ou ainda carregando) ficam as imagens: o pôster passando para o quadro final.
  const filme = $('filme'), dica = filme.querySelector('.filme-dica'), menu = document.querySelector('.menu');
  const VIDEOS = { deitado: 'imagens/novo/abertura', 'em-pe': 'imagens/novo/abertura-celular' };
  const formatoJanela = () => (window.innerWidth >= window.innerHeight ? 'deitado' : 'em-pe');
  let video = null, formatoVideo = '', reserva = null, progresso = 0, emenda = -1, reais = 0;
  let falhou = !!(navigator.connection && navigator.connection.saveData); // economia de dados: só as imagens

  function buscar() { // pula para o quadro do progresso, sem empilhar pulos enquanto um ainda está acontecendo
    if (!video || video.readyState < 1 || !video.duration || video.seeking) return;
    const alvo = progresso * video.duration; // a duração vem do próprio vídeo
    if (Math.abs(video.currentTime - alvo) > .04) video.currentTime = alvo;
    else if (video.readyState >= 2 && !filme.classList.contains('pronto')) { filme.classList.add('pronto'); acordar(); } // só aparece já no quadro certo
  }

  function trocarVideo(formato) {
    if (video) { video.removeAttribute('src'); video.load(); video.remove(); } // para de baixar o do outro formato
    filme.classList.remove('pronto');
    formatoVideo = formato;
    const v = document.createElement('video');
    v.muted = v.defaultMuted = v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.disablePictureInPicture = true;
    v.preload = 'auto';
    v.poster = VIDEOS[formato] + '-poster.jpg';
    v.addEventListener('loadedmetadata', () => {
      if (v !== video) return;
      // o Safari do iPhone só desenha quadros depois de um play: toca e pausa na hora
      const tocou = v.play();
      if (tocou) tocou.then(() => { v.pause(); buscar(); }, () => {});
      buscar();
    });
    v.addEventListener('loadeddata', () => { if (v === video) buscar(); });
    v.addEventListener('seeked', () => { if (v === video) buscar(); });
    v.addEventListener('error', () => {
      if (v !== video) return;
      filme.classList.remove('pronto');
      v.remove();
      video = null;
      falhou = true;
      acordar();
    });
    v.src = VIDEOS[formato] + '.mp4';
    video = v;
    filme.insertBefore(v, dica); // por cima das imagens de reserva, por baixo da dica
  }

  function desenharFilme(T) {
    // e: o vídeo some nos últimos 9%. r: menu, bonequinho e fala reais (que ficam por cima do vídeo) entram
    // logo antes, ainda com o vídeo inteiro embaixo mostrando as cópias deles no mesmo lugar. Se os dois
    // ficassem meio transparentes ao mesmo tempo, a soma escureceria no meio da emenda.
    const p = lim(T / VIDEO), e = faixa(p, EMENDA, 1), r = faixa(p, EMENDA - .015, EMENDA);
    if (e !== emenda || r !== reais) { // antes da emenda eles ficam invisíveis e sem clique (estão dentro do vídeo)
      emenda = e;
      reais = r;
      filme.style.visibility = p < 1 ? '' : 'hidden';
      filme.style.opacity = 1 - e;
      menu.style.opacity = r;
      menu.style.visibility = r > 0 ? 'visible' : 'hidden';
      html.style.setProperty('--emenda', r);
    }
    if (p >= 1) return; // passou do vídeo: nada a fazer (nem trocar de formato, que só baixaria à toa)
    const formato = formatoJanela();
    if (html.dataset.video !== formato) html.dataset.video = formato; // pôster e quadro final do formato
    if (!falhou && formato !== formatoVideo) trocarVideo(formato);
    dica.style.opacity = .8 * (1 - faixa(T, .01, .12)); // some assim que a pessoa começa a rolar
    progresso = p;
    buscar();
    const semVideo = !video || !filme.classList.contains('pronto');
    if (semVideo && p > 0 && !reserva) {
      reserva = document.createElement('div');
      reserva.className = 'filme-fim';
      filme.prepend(reserva);
    }
    if (reserva) reserva.style.opacity = semVideo ? lim(p / EMENDA) : 0;
  }

  // Clima: noite durante o vídeo e a abertura (o vídeo termina na noite); na frase, o horário de verdade.
  // Quem escolheu um horário no menu vê a escolha logo depois da emenda.
  function clima(T) {
    const hora = T < cena.frase.ini && !(escolheu && T >= VIDEO) ? 'noite' : horaEscolhida;
    if (html.dataset.hora !== hora) html.dataset.hora = hora;
  }

  // ═══ Relógio do desenho: roda só enquanto algo se mexe ═══
  let T = 0, ultimo = 0, rodando = false, comecou = false;
  // o quique da rolagem no topo (iPhone) deixa o scrollY negativo: nunca abaixo de zero
  const rolagem = () => Math.max(0, window.scrollY);
  function quadro(agora) {
    const dt = Math.min(.05, Math.max(.001, (agora - ultimo) / 1000)); // o primeiro quadro pode vir "antes" do agora
    ultimo = agora;
    const rolado = rolagem(), alvo = Math.min(FIM, rolado / tela);
    T = Math.abs(alvo - T) < .0006 ? alvo : mix(T, alvo, 1 - Math.exp(-dt * 9));
    clima(T);
    desenharFilme(T);
    desenhar(T);
    const andando = moverBoneco(T, rolado, dt, agora);
    if (T !== alvo || andando) requestAnimationFrame(quadro);
    else rodando = false;
  }
  function acordar() {
    if (rodando || !tela) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(quadro);
  }

  window.addEventListener('scroll', acordar, { passive: true });
  // o selo "no ar" (selo-no-ar.js) chega depois do banco responder: refaz a lista do que sobe
  window.addEventListener('selo:chegou', () => { CENAS.forEach((c) => { c.sobem = null; }); acordar(); });
  window.addEventListener('resize', () => {
    // no celular a barra do navegador muda só a altura: não remede, para nada pular
    if (html.clientWidth !== W || Math.abs(window.innerHeight - H) > 130) medir();
    acordar();
  });

  // ═══ Menu: pousa na cena já montada; a marca volta ao topo de verdade (começo do vídeo) ═══
  document.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', (e) => {
    const c = cena[a.hash.slice(1)];
    e.preventDefault();
    const topo = a.hash === '#abertura' ? 0 : c ? (c.ini + (c.pouso || 0) + (deitado || c.id === 'eu' ? 0 : .25)) * tela : $('bora').offsetTop;
    window.scrollTo({ top: topo, behavior: 'smooth' });
  }));

  // ═══ Título do contato sobe ao aparecer ═══
  const bora = [...document.querySelectorAll('.bora .titulo b')];
  bora.forEach((el) => por(el, 'translateY(115%) rotate(7deg)'));
  new IntersectionObserver((v, o) => {
    if (!v[0].isIntersecting) return;
    o.disconnect();
    bora.forEach((el, i) => { el.style.transition = 'transform .8s cubic-bezier(.2,1.3,.4,1) ' + i * .12 + 's'; el.style.transform = 'none'; });
  }, { threshold: .3 }).observe($('boraTitulo'));

  // ═══ Monte o seu site: o bonequinho comemora quando o site vai ao ar ═══
  window.addEventListener('site:publicado', () => {
    falar('no ar! ficou top.', false);
    boneco.classList.add('pula');
    setTimeout(() => boneco.classList.remove('pula'), 2500);
  });

  // ═══ Pedido enviado: festa ═══
  new MutationObserver(() => {
    if (!/enviado/i.test($('quoteStatus').textContent)) return;
    falar('recebi! valeu!', true);
    boneco.classList.add('pula');
    setTimeout(() => boneco.classList.remove('pula'), 2500);
    const cores = ['#ffb627', '#c3c8fa', '#12a150', '#f2a58c', '#1d5fa8'];
    for (let i = 0; i < 44; i++) {
      const p = document.createElement('i');
      p.className = 'confete';
      p.style.left = 8 + Math.random() * 84 + 'vw';
      p.style.background = cores[i % cores.length];
      document.body.append(p);
      p.animate([{ transform: 'none' }, { transform: 'translate(' + (Math.random() * 240 - 120) + 'px,' + H * 1.1 + 'px) rotate(' + Math.random() * 900 + 'deg)' }],
        { duration: 1500 + Math.random() * 1300, delay: Math.random() * 350, easing: 'cubic-bezier(.3,.1,.7,1)' }).onfinish = () => p.remove();
    }
  }).observe($('quoteStatus'), { childList: true, characterData: true, subtree: true });

  // antes de medir (esperando a fonte), já deixa o vídeo, o menu e o clima certos para onde a página abriu
  desenharFilme(rolagem() / window.innerHeight);
  clima(rolagem() / window.innerHeight);

  // espera a fonte (no máximo 1,2 s) para medir o nome já no tamanho certo.
  // Na primeira vez, o desenho já nasce no ponto da rolagem (página aberta rolada: âncora, voltar do navegador).
  const comecar = () => {
    medir();
    if (!comecou) { comecou = true; T = Math.min(FIM, rolagem() / tela); }
    acordar();
  };
  Promise.race([document.fonts.load("800 100px 'Bricolage Grotesque'"), new Promise((r) => setTimeout(r, 1200))]).then(comecar, comecar);
  window.addEventListener('load', () => document.fonts.ready.then(comecar));
})();
