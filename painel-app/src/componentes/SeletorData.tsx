import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { dataCurta, somarDias } from '../lib/formatos'
import { Calendario } from './Calendario'
import { Expansivel } from './Expansivel'

export interface Atalho {
  rotulo: string
  dias: number | null
}

interface Props {
  nome: string
  valor: string | null
  atalhos: Atalho[]
  aoMudar: (valor: string | null) => void
}

const dataDo = ({ dias }: Atalho) => (dias === null ? null : somarDias(dias))

export function SeletorData({ nome, valor, atalhos, aoMudar }: Props) {
  const [aberto, setAberto] = useState(false)
  const outroDia = valor !== null && !atalhos.some((a) => dataDo(a) === valor)

  return (
    <div className="seletor-data">
      <div className="escolhas" role="group" aria-label={nome}>
        {atalhos.map((atalho) => (
          <button
            key={atalho.rotulo}
            type="button"
            className="escolha"
            aria-pressed={valor === dataDo(atalho)}
            onClick={() => {
              aoMudar(dataDo(atalho))
              setAberto(false)
            }}
          >
            {atalho.rotulo}
          </button>
        ))}
        <button
          type="button"
          className="escolha"
          aria-pressed={outroDia}
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          <CalendarDays size={16} />
          {outroDia ? dataCurta(valor) : 'Outro dia'}
        </button>
      </div>

      <Expansivel aberto={aberto}>
        <Calendario
          selecionado={valor}
          aoEscolher={(dia) => {
            aoMudar(dia)
            setAberto(false)
          }}
        />
      </Expansivel>
    </div>
  )
}

export const ATALHOS_PRAZO: Atalho[] = [
  { rotulo: 'Sem prazo', dias: null },
  { rotulo: '1 semana', dias: 7 },
  { rotulo: '2 semanas', dias: 14 },
  { rotulo: '1 mês', dias: 30 },
]
