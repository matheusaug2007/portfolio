import { Check, ChevronDown, X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import type { Status } from '../dados/tipos'

export interface OpcaoSeletor {
  valor: string
  rotulo: string
  quantidade?: number
  status?: Status
}

interface Props {
  nome: string
  opcoes: OpcaoSeletor[]
  ativa: string
  aoTocar: (valor: string) => void
  /** Troca o botão com a escolha atual por um botão redondo com este ícone. */
  icone?: ReactNode
}

/** Só no celular: um botão que abre de baixo a lista completa de opções. */
export function Seletor({ nome, opcoes, ativa, aoTocar, icone }: Props) {
  const painel = useRef<HTMLDialogElement>(null)
  const atual = opcoes.find((o) => o.valor === ativa)
  const abrir = () => painel.current?.showModal()
  const fechar = () => painel.current?.close()

  const conteudo = (opcao: OpcaoSeletor) => (
    <>
      {opcao.status && <span className={`ponto ${opcao.status}`} />}
      {opcao.rotulo}
      {opcao.quantidade !== undefined && <small>{opcao.quantidade}</small>}
    </>
  )

  return (
    <>
      {icone ? (
        <button type="button" className="redondo" aria-label={nome} aria-haspopup="dialog" onClick={abrir}>
          {icone}
        </button>
      ) : (
        <button type="button" className="seletor" aria-haspopup="dialog" onClick={abrir}>
          {atual && conteudo(atual)}
          <ChevronDown size={18} className="seletor-seta" aria-label={nome} />
        </button>
      )}

      <dialog
        ref={painel}
        className="painel"
        aria-label={nome}
        // Toque fora do conteúdo fecha.
        onClick={(e) => e.target === e.currentTarget && fechar()}
      >
        <div className="painel-corpo">
          <header>
            <h2>{nome}</h2>
            <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}>
              <X size={18} />
            </button>
          </header>
          <div className="seletor-lista">
            {opcoes.map((opcao) => (
              <button
                key={opcao.valor}
                type="button"
                aria-pressed={opcao.valor === ativa}
                onClick={() => {
                  fechar()
                  if (opcao.valor !== ativa) aoTocar(opcao.valor)
                }}
              >
                {conteudo(opcao)}
                {opcao.valor === ativa && <Check size={18} className="seletor-marca" />}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  )
}
