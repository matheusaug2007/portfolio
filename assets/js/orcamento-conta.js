/* Conta do pedido de orçamento: faixa de preço e texto do resumo.
   Sem tela: quem desenha a conversa é o orcamento-conversa.js.
   Para mudar os preços, mexa só em PRECOS. Testes em tests/orcamento-conta.test.js. */
(function (raiz) {
  'use strict';

  // [mínimo, máximo] em reais. Valores provisórios: ajustar antes de ir ao ar.
  const PRECOS = {
    base: {
      barbearia: [900, 1500],
      restaurante: [900, 1500],
      loja: [1500, 2800],
      clinica: [1200, 2000],
      outro: [900, 1800],
    },
    // recursos que dão mais trabalho; os outros já vêm no preço base
    extras: { agenda: [400, 800], loja_online: [800, 1500] },
    urgente: 1.2,
  };

  const TIPOS = [
    { id: 'barbearia', nome: 'Barbearia' },
    { id: 'restaurante', nome: 'Restaurante' },
    { id: 'loja', nome: 'Loja' },
    { id: 'clinica', nome: 'Clínica' },
    { id: 'outro', nome: 'Outro negócio' },
  ];

  // mesmos ids dos blocos do "Monte o seu site", mais a loja online
  const RECURSOS = [
    { id: 'agenda', nome: 'Agenda online' },
    { id: 'lista', nome: 'Cardápio ou preços' },
    { id: 'fotos', nome: 'Fotos' },
    { id: 'depo', nome: 'Avaliações' },
    { id: 'mapa', nome: 'Mapa' },
    { id: 'whats', nome: 'Botão de WhatsApp' },
    { id: 'loja_online', nome: 'Loja online' },
  ];

  const PRAZOS = { urgente: 'urgente', mes: 'para este mês', sem_pressa: 'sem pressa' };

  const centena = (valor) => Math.round(valor / 100) * 100;
  const unicos = (lista) => [...new Set(lista || [])];

  function calcularFaixa(respostas) {
    let [min, max] = PRECOS.base[respostas.tipo] || PRECOS.base.outro;
    unicos(respostas.recursos).forEach((id) => {
      const extra = PRECOS.extras[id];
      if (extra) { min += extra[0]; max += extra[1]; }
    });
    const fator = respostas.prazo === 'urgente' ? PRECOS.urgente : 1;
    return [centena(min * fator), centena(max * fator)];
  }

  const reais = (valor) => 'R$ ' + String(valor).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const formatarFaixa = ([min, max]) => reais(min) + ' a ' + reais(max);

  // "a, b e c"
  const juntar = (itens) => (itens.length > 1 ? itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1] : itens[0] || '');

  function montarResumo(respostas) {
    const tipo = TIPOS.find((t) => t.id === respostas.tipo) || TIPOS[TIPOS.length - 1];
    const recursos = unicos(respostas.recursos)
      .map((id) => RECURSOS.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => r.nome.toLowerCase());
    let texto = (respostas.temSite === 'refazer' ? 'Quero refazer o site de ' : 'Quero um site para ') + tipo.nome.toLowerCase();
    if (recursos.length) texto += ' com ' + juntar(recursos);
    texto += '. Prazo: ' + (PRAZOS[respostas.prazo] || PRAZOS.sem_pressa) + '.';
    return texto;
  }

  const conta = { PRECOS, TIPOS, RECURSOS, PRAZOS, calcularFaixa, formatarFaixa, montarResumo };
  if (typeof module !== 'undefined' && module.exports) module.exports = conta;
  else raiz.OrcamentoConta = conta;
})(typeof window !== 'undefined' ? window : globalThis);
