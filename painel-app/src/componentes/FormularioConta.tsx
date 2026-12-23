import { useState, type FormEvent } from 'react'
import type { Conta } from '../dados/tipos'
import { lerValor } from '../lib/formatos'
import { Interruptor } from './Interruptor'
import { SeletorData, type Atalho } from './SeletorData'

const ATALHOS: Atalho[] = [
  { rotulo: 'Hoje', dias: 0 },
  { rotulo: '7 dias', dias: 7 },
  { rotulo: '30 dias', dias: 30 },
]

export type CamposConta = Omit<Conta, 'id' | 'paga_em' | 'veio_de' | 'dia_do_vencimento'>

interface Props {
  inicial: CamposConta
  aoSalvar: (campos: CamposConta) => void
  /** Só na edição. */
  aoApagar?: () => void
}

/** "1510.9" → "1510,90", para o campo mostrar o valor como se digita. */
const valorNoCampo = (valor: number) => (valor > 0 ? valor.toFixed(2).replace('.', ',').replace(/,00$/, '') : '')

export function FormularioConta({ inicial, aoSalvar, aoApagar }: Props) {
  const [campos, setCampos] = useState(inicial)
  const [valor, setValor] = useState(() => valorNoCampo(inicial.valor))
  const mudar = (mudancas: Partial<CamposConta>) => setCampos((atual) => ({ ...atual, ...mudancas }))
  const numero = lerValor(valor)
  const pronto = campos.nome.trim() !== '' && numero > 0

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!pronto) return
    aoSalvar({ ...campos, nome: campos.nome.trim(), anotacao: campos.anotacao.trim(), valor: numero })
  }

  return (
    <form className="gaveta" onSubmit={salvar}>
      <input
        className="campo"
        placeholder="Qual conta (luz, internet, cartão...)"
        aria-label="Nome da conta"
        maxLength={120}
        value={campos.nome}
        onChange={(e) => mudar({ nome: e.target.value })}
        autoFocus
      />
      <input
        className="campo campo-valor"
        inputMode="decimal"
        placeholder="R$ 0"
        aria-label="Valor"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
      />
      <SeletorData nome="Vencimento" valor={campos.vencimento} atalhos={ATALHOS} aoMudar={(data) => data && mudar({ vencimento: data })} />
      <Interruptor
        ligado={campos.repete_todo_mes}
        aoMudar={(repete_todo_mes) => mudar({ repete_todo_mes })}
        rotulo="Repete todo mês"
        texto="Repete todo mês"
      />
      <textarea
        className="campo"
        rows={2}
        placeholder="Anotação (opcional)"
        aria-label="Anotação"
        maxLength={2000}
        value={campos.anotacao}
        onChange={(e) => mudar({ anotacao: e.target.value })}
      />
      <button type="submit" className="botao" disabled={!pronto}>
        Salvar conta
      </button>
      {aoApagar && (
        <button type="button" className="texto-botao" onClick={aoApagar}>
          Apagar
        </button>
      )}
    </form>
  )
}
