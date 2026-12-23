import { useState, type FormEvent } from 'react'
import type { Acerto } from '../dados/tipos'
import { lerValor } from '../lib/formatos'
import { Escolhas } from './Escolhas'
import { SeletorData, type Atalho } from './SeletorData'

const ATALHOS: Atalho[] = [
  { rotulo: 'Sem data', dias: null },
  { rotulo: '7 dias', dias: 7 },
  { rotulo: '30 dias', dias: 30 },
]

const LADOS = [
  { valor: 'eu', rotulo: 'Eu devo' },
  { valor: 'pessoa', rotulo: 'Me devem' },
] as const

export type CamposAcerto = Omit<Acerto, 'id' | 'acertado_em'>

interface Props {
  inicial: CamposAcerto
  aoSalvar: (campos: CamposAcerto) => void
  /** Só na edição. */
  aoApagar?: () => void
}

export function FormularioAcerto({ inicial, aoSalvar, aoApagar }: Props) {
  const [campos, setCampos] = useState(inicial)
  const [valor, setValor] = useState(() =>
    inicial.valor > 0 ? inicial.valor.toFixed(2).replace('.', ',').replace(/,00$/, '') : '',
  )
  const mudar = (mudancas: Partial<CamposAcerto>) => setCampos((atual) => ({ ...atual, ...mudancas }))
  const numero = lerValor(valor)
  const pronto = campos.pessoa.trim() !== '' && numero > 0

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!pronto) return
    aoSalvar({ ...campos, pessoa: campos.pessoa.trim(), anotacao: campos.anotacao.trim(), valor: numero })
  }

  return (
    <form className="gaveta" onSubmit={salvar}>
      <Escolhas
        nome="Quem deve"
        unica
        opcoes={[...LADOS]}
        marcadas={[campos.eu_devo ? 'eu' : 'pessoa']}
        aoTocar={(lado) => mudar({ eu_devo: lado === 'eu' })}
      />
      <input
        className="campo"
        placeholder="Com quem"
        aria-label="Pessoa"
        maxLength={120}
        value={campos.pessoa}
        onChange={(e) => mudar({ pessoa: e.target.value })}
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
      <SeletorData nome="Acertar até" valor={campos.data} atalhos={ATALHOS} aoMudar={(data) => mudar({ data })} />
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
        Salvar acerto
      </button>
      {aoApagar && (
        <button type="button" className="texto-botao" onClick={aoApagar}>
          Apagar
        </button>
      )}
    </form>
  )
}
