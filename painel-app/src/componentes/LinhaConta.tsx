import { Check, Repeat, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Conta } from '../dados/tipos'
import { proximoVencimento } from '../lib/contas'
import { diasAte, moeda, porExtenso, quando, urgencia } from '../lib/formatos'
import { useAvisar } from './Avisos'
import { Expansivel } from './Expansivel'
import { FormularioConta } from './FormularioConta'

/** "Vence amanhã", "Venceu há 2 dias", "Vence em 10 de janeiro". */
export function textoDoVencimento(iso: string) {
  const dias = diasAte(iso)
  if (dias < 0) return `Venceu ${quando(iso)}`
  return dias > 7 ? `Vence em ${porExtenso(iso)}` : `Vence ${quando(iso)}`
}

/** Uma conta a pagar: o círculo marca como paga e o texto abre a edição. `aoPagar` avisa quando ela foi paga. */
export function LinhaConta({ conta, aoPagar }: { conta: Conta; aoPagar?: (id: string) => void }) {
  const { contas, alternarConta, atualizarConta, apagarConta, criarConta } = useDados()
  const avisar = useAvisar()
  const [editando, setEditando] = useState(false)

  function pagar() {
    const vaiNascer = !conta.paga_em && conta.repete_todo_mes && !contas.some((c) => c.veio_de === conta.id)
    alternarConta(conta.id)
    if (!conta.paga_em) aoPagar?.(conta.id)
    const texto = conta.paga_em
      ? 'Conta reaberta'
      : vaiNascer
        ? `Conta paga · a de ${porExtenso(proximoVencimento(conta.vencimento, conta.dia_do_vencimento))} já está na lista`
        : 'Conta paga'
    avisar(texto, () => alternarConta(conta.id))
  }

  function apagar() {
    const { nome, valor, vencimento, repete_todo_mes, anotacao } = conta
    apagarConta(conta.id)
    avisar('Conta apagada', () => criarConta({ nome, valor, vencimento, repete_todo_mes, anotacao }))
  }

  return (
    <>
      <div className={conta.paga_em ? 'lembrete feito' : 'lembrete'}>
        <button
          type="button"
          className="marcar"
          aria-label={`Paga: ${conta.nome}`}
          aria-pressed={Boolean(conta.paga_em)}
          onClick={pagar}
        >
          <span>
            <Check size={16} />
          </span>
        </button>
        <button type="button" className="lembrete-texto" aria-expanded={editando} onClick={() => setEditando(!editando)}>
          <strong>{conta.nome}</strong>
          <small className={conta.paga_em ? undefined : `prazo ${urgencia(conta.vencimento)}`}>
            {conta.paga_em ? `Paga em ${porExtenso(conta.paga_em)}` : textoDoVencimento(conta.vencimento)}
            {conta.repete_todo_mes && (
              <Repeat size={13} className="minhas-repete" role="img" aria-label="Repete todo mês" />
            )}
          </small>
          {conta.anotacao && <small>{conta.anotacao}</small>}
        </button>
        <strong className="minhas-valor">{moeda(conta.valor)}</strong>
        <button type="button" className="minhas-apagar" aria-label={`Apagar: ${conta.nome}`} onClick={apagar}>
          <Trash2 size={17} />
        </button>
      </div>

      <Expansivel aberto={editando}>
        <FormularioConta
          inicial={conta}
          aoApagar={apagar}
          aoSalvar={({ nome, valor, vencimento, repete_todo_mes, anotacao }) => {
            atualizarConta(conta.id, { nome, valor, vencimento, repete_todo_mes, anotacao })
            setEditando(false)
            avisar('Conta salva')
          }}
        />
      </Expansivel>
    </>
  )
}
