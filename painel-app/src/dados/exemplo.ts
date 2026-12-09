// Tudo aqui é inventado. O repositório é público: nunca coloque dados reais.
import { somarDias } from '../lib/formatos'
import type { Cliente, Cobranca, Conversa, Trabalho } from './tipos'

export const clientesExemplo: Cliente[] = [
  { id: 'c1', nome: 'Padaria Aurora', contato: '(00) 90000-0001', observacoes: 'Prefere mensagem à tarde.' },
  { id: 'c2', nome: 'Estúdio Maré', contato: 'contato@example.com', observacoes: '' },
  { id: 'c3', nome: 'Clínica Horizonte', contato: '(00) 90000-0003', observacoes: '' },
  { id: 'c4', nome: 'Ateliê Girassol', contato: '(00) 90000-0004', observacoes: 'Responde nos fins de semana.' },
  { id: 'c5', nome: 'Oficina do Vale', contato: '(00) 90000-0005', observacoes: '' },
]

function trabalho(dados: Partial<Trabalho> & Pick<Trabalho, 'id' | 'nome' | 'tipos' | 'status'>): Trabalho {
  return {
    icone: '',
    cliente_id: null,
    link_site: '',
    link_repositorio: '',
    hospedagem: '',
    proximo_passo: '',
    prazo: null,
    observacoes: '',
    atualizado_em: somarDias(-1),
    ...dados,
  }
}

export const trabalhosExemplo: Trabalho[] = [
  trabalho({
    id: 't1',
    nome: 'Site da padaria',
    icone: 'padaria',
    tipos: ['cliente', 'profissional'],
    status: 'ativo',
    cliente_id: 'c1',
    link_site: 'https://example.com/padaria',
    link_repositorio: 'https://example.com/repositorio/padaria',
    hospedagem: 'Netlify',
    proximo_passo: 'Enviar as fotos finais para aprovação',
    prazo: somarDias(3),
    observacoes: 'Cardápio muda toda segunda.',
  }),
  trabalho({
    id: 't2',
    nome: 'Agenda do estúdio',
    icone: 'agenda',
    tipos: ['cliente'],
    status: 'ativo',
    cliente_id: 'c2',
    link_repositorio: 'https://example.com/repositorio/agenda',
    hospedagem: 'Netlify',
    proximo_passo: 'Montar a tela de horários',
    prazo: somarDias(12),
  }),
  trabalho({
    id: 't3',
    nome: 'Escala de voluntários',
    icone: 'pessoas',
    tipos: ['igreja'],
    status: 'ativo',
    link_site: 'https://example.com/escala',
    hospedagem: 'Netlify',
    proximo_passo: 'Testar o envio da escala',
    prazo: somarDias(6),
  }),
  trabalho({
    id: 't4',
    nome: 'Trabalho de banco de dados',
    icone: 'banco',
    tipos: ['faculdade'],
    status: 'ativo',
    proximo_passo: 'Revisar o diagrama',
    prazo: somarDias(-2),
  }),
  trabalho({
    id: 't5',
    nome: 'Orçamentos da oficina',
    icone: 'ferramenta',
    tipos: ['cliente', 'profissional'],
    status: 'ativo',
    cliente_id: 'c5',
    proximo_passo: 'Fechar o escopo por mensagem',
    prazo: somarDias(18),
  }),
  trabalho({
    id: 't6',
    nome: 'Convite digital',
    icone: 'carta',
    tipos: ['modelo'],
    status: 'ativo',
    link_site: 'https://example.com/convite',
    hospedagem: 'Netlify',
    proximo_passo: 'Gravar o vídeo de demonstração',
  }),
  trabalho({
    id: 't7',
    nome: 'Loja do ateliê',
    icone: 'compras',
    tipos: ['cliente'],
    status: 'pausado',
    cliente_id: 'c4',
    proximo_passo: 'Esperar o catálogo de produtos',
    prazo: somarDias(25),
  }),
  trabalho({
    id: 't8',
    nome: 'Controle de gastos',
    icone: 'dinheiro',
    tipos: ['pessoal'],
    status: 'pausado',
    link_repositorio: 'https://example.com/repositorio/gastos',
    proximo_passo: 'Decidir as categorias',
  }),
  trabalho({
    id: 't9',
    nome: 'Página da clínica',
    icone: 'saude',
    tipos: ['cliente', 'profissional'],
    status: 'finalizado',
    cliente_id: 'c3',
    link_site: 'https://example.com/clinica',
    hospedagem: 'Netlify',
  }),
  trabalho({
    id: 't10',
    nome: 'Cardápio online',
    icone: 'comida',
    tipos: ['modelo', 'profissional'],
    status: 'finalizado',
    link_site: 'https://example.com/cardapio',
    hospedagem: 'Vercel',
  }),
  trabalho({ id: 't11', nome: 'Blog antigo', icone: 'livro',tipos: ['pessoal'], status: 'arquivado' }),
]

export const cobrancasExemplo: Cobranca[] = [
  { id: 'b1', trabalho_id: 't1', descricao: 'Entrada', valor: 400, vencimento: somarDias(-20), pago_em: somarDias(-19) },
  { id: 'b2', trabalho_id: 't1', descricao: 'Final', valor: 600, vencimento: somarDias(5), pago_em: null },
  { id: 'b3', trabalho_id: 't2', descricao: 'Entrada', valor: 500, vencimento: somarDias(2), pago_em: null },
  { id: 'b4', trabalho_id: 't9', descricao: 'Final', valor: 350, vencimento: somarDias(-4), pago_em: null },
  { id: 'b5', trabalho_id: 't7', descricao: 'Parcela', valor: 250, vencimento: somarDias(28), pago_em: null },
]

export const conversasExemplo: Conversa[] = [
  {
    id: 'v1',
    cliente_id: 'c1',
    trabalho_id: 't1',
    data: somarDias(-2),
    anotacao: 'Pediu para trocar a foto da capa e colocar o horário de domingo.',
  },
  { id: 'v2', cliente_id: 'c1', trabalho_id: 't1', data: somarDias(-9), anotacao: 'Aprovou o layout.' },
  { id: 'v3', cliente_id: 'c2', trabalho_id: 't2', data: somarDias(-5), anotacao: 'Quer marcar horários pelo celular.' },
  { id: 'v4', cliente_id: 'c4', trabalho_id: 't7', data: somarDias(-15), anotacao: 'Catálogo atrasou. Retomar no mês que vem.' },
]
