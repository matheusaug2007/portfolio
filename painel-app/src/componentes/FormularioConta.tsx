import { useState, type FormEvent } from 'react'
import { useDados } from '../dados/Dados'
import type { Conta } from '../dados/tipos'
import { lerValor, mascaraValor } from '../lib/formatos'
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

export function FormularioConta({ inicial, aoSalvar, aoApagar }: Props) {
  const { categorias } = useDados()
  const [campos, setCampos] = useState(inicial)
  const [valor, setValor] = useState(() => mascaraValor(inicial.valor.toFixed(2)))
  const mudar = (mudancas: Partial<CamposConta>) => setCampos((atual) => ({ ...atual, ...mudancas }))
  // Parcelas só valem para conta que repete todo mês.
  const [emParcelas, setEmParcelas] = useState(inicial.parcelas !== null)
  const [totalTexto, setTotalTexto] = useState(inicial.parcelas === null ? '' : String(inicial.parcelas))
  const [atualTexto, setAtualTexto] = useState(inicial.parcela === null ? '1' : String(inicial.parcela))
  const numero = lerValor(valor)
  const parcelado = campos.repete_todo_mes && emParcelas
  const total = Number(totalTexto)
  const atual = Number(atualTexto)
  const parcelasCertas = !parcelado || (total >= 2 && total <= 99 && atual >= 1 && atual <= total)
  const pronto = campos.nome.trim() !== '' && numero > 0 && parcelasCertas

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!pronto) return
    aoSalvar({
      ...campos,
      nome: campos.nome.trim(),
      anotacao: campos.anotacao.trim(),
      valor: numero,
      parcela: parcelado ? atual : null,
      parcelas: parcelado ? total : null,
    })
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
        inputMode="numeric"
        placeholder="0,00"
        aria-label="Valor"
        value={valor}
        onChange={(e) => setValor(mascaraValor(e.target.value))}
      />
      {categorias.length > 0 && (
        <div className="escolhas" role="group" aria-label="Categoria">
          {categorias.map((c) => (
            <button
              key={c.id}
              type="button"
              className="escolha"
              aria-pressed={campos.categoria_id === c.id}
              // Tocar de novo tira a categoria.
              onClick={() => mudar({ categoria_id: campos.categoria_id === c.id ? null : c.id })}
            >
              <i className="bolinha" style={{ background: c.cor }} />
              {c.nome}
            </button>
          ))}
        </div>
      )}
      <SeletorData nome="Vencimento" valor={campos.vencimento} atalhos={ATALHOS} aoMudar={(data) => data && mudar({ vencimento: data })} />
      <Interruptor
        ligado={campos.repete_todo_mes}
        aoMudar={(repete_todo_mes) => mudar({ repete_todo_mes })}
        rotulo="Repete todo mês"
        texto="Repete todo mês"
      />
      {campos.repete_todo_mes && (
        <Interruptor ligado={emParcelas} aoMudar={setEmParcelas} rotulo="Em parcelas" texto="Em parcelas" />
      )}
      {parcelado && (
        <div className="lembrete-campos">
          <label>
            Quantas vezes
            <input
              className="campo"
              inputMode="numeric"
              placeholder="12"
              value={totalTexto}
              onChange={(e) => setTotalTexto(e.target.value.replace(/\D/g, '').slice(0, 2))}
            />
          </label>
          <label>
            Esta é a parcela
            <input
              className="campo"
              inputMode="numeric"
              placeholder="1"
              value={atualTexto}
              onChange={(e) => setAtualTexto(e.target.value.replace(/\D/g, '').slice(0, 2))}
            />
          </label>
        </div>
      )}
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
