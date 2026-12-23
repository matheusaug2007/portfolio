// Testes da conta do pedido de orçamento. Rodar com: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularFaixa, formatarFaixa, montarResumo } = require('../assets/js/orcamento-conta.js');

const pedido = (extra) => ({ tipo: 'barbearia', temSite: 'nao', recursos: [], prazo: 'mes', ...extra });

test('recurso leve não soma ao preço base', () => {
  assert.deepEqual(calcularFaixa(pedido({ recursos: ['fotos'] })), [900, 1500]);
});

test('agenda soma ao preço base', () => {
  assert.deepEqual(calcularFaixa(pedido({ recursos: ['agenda'] })), [1300, 2300]);
});

test('agenda e loja online somam juntas', () => {
  assert.deepEqual(calcularFaixa(pedido({ tipo: 'loja', recursos: ['agenda', 'loja_online'] })), [2700, 5100]);
});

test('urgente soma 20% e arredonda para a centena', () => {
  assert.deepEqual(calcularFaixa(pedido({ tipo: 'clinica', prazo: 'urgente' })), [1400, 2400]);
});

test('refazer custa igual a um site novo', () => {
  assert.deepEqual(calcularFaixa(pedido({ temSite: 'refazer' })), calcularFaixa(pedido()));
});

test('tipo desconhecido usa a base de "outro"', () => {
  assert.deepEqual(calcularFaixa(pedido({ tipo: 'padaria' })), [900, 1800]);
});

test('recurso repetido conta uma vez só', () => {
  assert.deepEqual(calcularFaixa(pedido({ recursos: ['agenda', 'agenda'] })), [1300, 2300]);
});

test('formata a faixa em reais com ponto de milhar', () => {
  assert.equal(formatarFaixa([1300, 2300]), 'R$ 1.300 a R$ 2.300');
  assert.equal(formatarFaixa([900, 1500]), 'R$ 900 a R$ 1.500');
});

test('resumo traz o tipo, os recursos e o prazo', () => {
  const texto = montarResumo(pedido({ recursos: ['agenda', 'fotos'], prazo: 'urgente' }));
  assert.match(texto, /barbearia/i);
  assert.match(texto, /agenda/i);
  assert.match(texto, /fotos/i);
  assert.match(texto, /urgente/i);
  assert.ok(texto.length >= 5 && texto.length <= 2000);
});

test('resumo diz quando é para refazer um site', () => {
  assert.match(montarResumo(pedido({ temSite: 'refazer' })), /refazer/i);
});

test('resumo sem recursos não fala "com"', () => {
  assert.doesNotMatch(montarResumo(pedido()), /\bcom\b/);
});
