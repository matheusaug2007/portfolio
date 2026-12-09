import { Check, Plus, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { useDados } from '../dados/Dados'
import type { Cobranca } from '../dados/tipos'
import { dataCurta, lerValor, moeda, somarDias, urgencia } from '../lib/formatos'
import { entrada } from '../lib/movimento'
import { useAvisar } from './Avisos'
import { Escolhas } from './Escolhas'
import { Expansivel } from './Expansivel'
import { SeletorData, type Atalho } from './SeletorData'

const DESCRICOES = ['Entrada', 'Parcela', 'Final', 'Mensalidade']

const ATALHOS_VENCIMENTO: Atalho[] = [
  { rotulo: 'Hoje', dias: 0 },
  { rotulo: '7 dias', dias: 7 },
  { rotulo: '30 dias', dias: 30 },
]

export function Cobrancas({ trabalhoId }: { trabalhoId: string }) {
  const { cobrancas, criarCobranca, alternarPagamento } = useDados()
  const avisar = useAvisar()
  const [abrindo, setAbrindo] = useState(false)
  const [descricao, setDescricao] = useState(DESCRICOES[0])
  const [valor, setValor] = useState('')
  const [vencimento, setVencimento] = useState<string | null>(() => somarDias(7))

  const lista = cobrancas
    .filter((c) => c.trabalho_id === trabalhoId)
    .sort((a, b) => (a.vencimento ?? '9').localeCompare(b.vencimento ?? '9'))
  const emAberto = lista.filter((c) => !c.pago_em).reduce((soma, c) => soma + c.valor, 0)

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    const numero = lerValor(valor)
    if (!(numero > 0)) return
    criarCobranca({ trabalho_id: trabalhoId, descricao, valor: numero, vencimento })
    setValor('')
    setAbrindo(false)
    avisar('Cobrança salva')
  }

  function marcar(cobranca: Cobranca) {
    alternarPagamento(cobranca.id)
    avisar(cobranca.pago_em ? 'Cobrança reaberta' : 'Cobrança paga', () => alternarPagamento(cobranca.id))
  }

  return (
    <section className="bloco">
      <header className="bloco-topo">
        <h2>Cobranças</h2>
        {emAberto > 0 && <strong className="bloco-total">{moeda(emAberto)}</strong>}
        <button
          type="button"
          className="redondo mais-menos"
          aria-label={abrindo ? 'Fechar' : 'Nova cobrança'}
          aria-expanded={abrindo}
          onClick={() => setAbrindo(!abrindo)}
        >
          {abrindo ? <X size={18} /> : <Plus size={18} />}
        </button>
      </header>

      <Expansivel aberto={abrindo}>
        <form className="gaveta" onSubmit={salvar}>
          <Escolhas
            nome="Descrição"
            unica
            opcoes={DESCRICOES.map((d) => ({ valor: d, rotulo: d }))}
            marcadas={[descricao]}
            aoTocar={setDescricao}
          />
          <input
            className="campo campo-valor"
            inputMode="decimal"
            placeholder="R$ 0"
            aria-label="Valor"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            autoFocus
          />
          <SeletorData nome="Vencimento" valor={vencimento} atalhos={ATALHOS_VENCIMENTO} aoMudar={setVencimento} />
          <button type="submit" className="botao" disabled={!(lerValor(valor) > 0)}>
            Salvar cobrança
          </button>
        </form>
      </Expansivel>

      {lista.length === 0 && !abrindo && <p className="vazio-linha">Nenhuma cobrança</p>}

      <ul className="linhas">
        {lista.map((cobranca, i) => (
          <motion.li
            key={cobranca.id}
            className={cobranca.pago_em ? 'linha paga' : 'linha'}
            variants={entrada}
            custom={i}
            initial="fora"
            animate="dentro"
          >
            <button
              type="button"
              className="marcar"
              aria-pressed={Boolean(cobranca.pago_em)}
              aria-label={`${cobranca.descricao}: paga`}
              onClick={() => marcar(cobranca)}
            >
              <motion.span
                initial={false}
                animate={{ scale: cobranca.pago_em ? 1 : 0.3, opacity: cobranca.pago_em ? 1 : 0 }}
                transition={{ type: 'spring', stiffness: 520, damping: 30 }}
              >
                <Check size={15} strokeWidth={3} />
              </motion.span>
            </button>
            <div className="linha-texto">
              <span>{cobranca.descricao}</span>
              {cobranca.pago_em ? (
                <small>Pago em {dataCurta(cobranca.pago_em)}</small>
              ) : (
                cobranca.vencimento && (
                  <small className={`prazo ${urgencia(cobranca.vencimento)}`}>
                    Vence em {dataCurta(cobranca.vencimento)}
                  </small>
                )
              )}
            </div>
            <strong>{moeda(cobranca.valor)}</strong>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
