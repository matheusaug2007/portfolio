import { useState, type FormEvent } from 'react'
import { useDados } from '../dados/Dados'
import type { Lembrete } from '../dados/tipos'
import { SeletorData, type Atalho } from './SeletorData'

const ATALHOS: Atalho[] = [
  { rotulo: 'Hoje', dias: 0 },
  { rotulo: 'Amanhã', dias: 1 },
]

export type CamposLembrete = Omit<Lembrete, 'id' | 'feito'>

interface Props {
  inicial: CamposLembrete
  aoSalvar: (campos: CamposLembrete) => void
  /** Só na edição. */
  aoApagar?: () => void
}

export function FormularioLembrete({ inicial, aoSalvar, aoApagar }: Props) {
  const { trabalhos, tiposLembrete } = useDados()
  const [campos, setCampos] = useState(inicial)
  const mudar = (mudancas: Partial<CamposLembrete>) => setCampos((atual) => ({ ...atual, ...mudancas }))

  // Projetos em andamento, mais o que já estava escolhido.
  const projetos = trabalhos.filter((t) => t.status === 'ativo' || t.status === 'pausado' || t.id === inicial.trabalho_id)

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!campos.titulo.trim()) return
    aoSalvar({ ...campos, titulo: campos.titulo.trim(), anotacao: campos.anotacao.trim() })
  }

  return (
    <form className="gaveta" onSubmit={salvar}>
      <input
        className="campo"
        placeholder="O que lembrar"
        aria-label="Título"
        maxLength={120}
        value={campos.titulo}
        onChange={(e) => mudar({ titulo: e.target.value })}
        autoFocus
      />
      <div className="escolhas" role="group" aria-label="Tipo">
        {tiposLembrete
          .filter((t) => !t.chave)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              className="escolha"
              aria-pressed={campos.tipo_id === t.id}
              // Tocar de novo tira o tipo.
              onClick={() => mudar({ tipo_id: campos.tipo_id === t.id ? null : t.id })}
            >
              <i className="bolinha" style={{ background: t.cor }} />
              {t.nome}
            </button>
          ))}
      </div>
      <div className="lembrete-campos">
        <label>
          Horário (opcional)
          <input
            type="time"
            className="campo"
            value={campos.horario ?? ''}
            onChange={(e) => mudar({ horario: e.target.value || null })}
          />
        </label>
        <label>
          Projeto (opcional)
          <select
            className="campo"
            value={campos.trabalho_id ?? ''}
            onChange={(e) => mudar({ trabalho_id: e.target.value || null })}
          >
            <option value="">Nenhum</option>
            {projetos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <textarea
        className="campo"
        rows={3}
        placeholder="Anotação (opcional)"
        aria-label="Anotação"
        maxLength={2000}
        value={campos.anotacao}
        onChange={(e) => mudar({ anotacao: e.target.value })}
      />
      <SeletorData nome="Dia" valor={campos.data} atalhos={ATALHOS} aoMudar={(data) => data && mudar({ data })} />
      <button type="submit" className="botao" disabled={!campos.titulo.trim()}>
        Salvar lembrete
      </button>
      {aoApagar && (
        <button type="button" className="texto-botao" onClick={aoApagar}>
          Apagar
        </button>
      )}
    </form>
  )
}
