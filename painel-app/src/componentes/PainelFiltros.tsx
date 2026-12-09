import { SlidersHorizontal, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { NOME_TIPO, TIPOS, type Tipo } from '../dados/tipos'
import { Escolhas } from './Escolhas'

interface Props {
  tipos: string[]
  receber: boolean
  resultados: number
  aoTocarTipo: (tipo: Tipo) => void
  aoTocarReceber: () => void
  aoLimpar: () => void
}

/** Painel de baixo no celular e popover no computador. */
export function PainelFiltros({ tipos, receber, resultados, aoTocarTipo, aoTocarReceber, aoLimpar }: Props) {
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDialogElement>(null)
  // Muda a cada abertura, para as opções entrarem de novo.
  const [abertura, setAbertura] = useState(0)
  const ativos = tipos.length + (receber ? 1 : 0)
  const fechar = () => painel.current?.close()

  function abrir() {
    const dialogo = painel.current
    if (!botao.current || !dialogo) return
    // A posição do popover só é usada no computador (ver estilos).
    const { bottom, right } = botao.current.getBoundingClientRect()
    dialogo.style.setProperty('--topo', `${bottom + 8}px`)
    dialogo.style.setProperty('--direita', `${document.documentElement.clientWidth - right}px`)
    // Recria o conteúdo antes de abrir, para o foco não se perder.
    flushSync(() => setAbertura((n) => n + 1))
    dialogo.showModal()
  }

  return (
    <>
      <button ref={botao} type="button" className="filtrar" aria-haspopup="dialog" onClick={abrir}>
        <SlidersHorizontal size={18} />
        Filtrar
        {ativos > 0 && <b aria-label={`${ativos} ativos`}>{ativos}</b>}
      </button>

      <dialog
        ref={painel}
        className="painel"
        aria-label="Filtros"
        // Toque fora do conteúdo fecha.
        onClick={(e) => e.target === e.currentTarget && fechar()}
      >
        <motion.div key={abertura} className="painel-corpo" initial="fora" animate="dentro">
          <header>
            <h2>Filtrar</h2>
            <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}>
              <X size={18} />
            </button>
          </header>

          <h3>Tipo</h3>
          <Escolhas
            nome="Tipo"
            opcoes={TIPOS.map((t) => ({ valor: t, rotulo: NOME_TIPO[t] }))}
            marcadas={tipos as Tipo[]}
            aoTocar={aoTocarTipo}
          />

          <h3>Cobrança</h3>
          <Escolhas
            nome="Cobrança"
            ordem={TIPOS.length}
            opcoes={[{ valor: 'receber', rotulo: 'A receber' }]}
            marcadas={receber ? ['receber'] : []}
            aoTocar={aoTocarReceber}
          />

          <footer>
            <button type="button" className="botao botao-contorno" disabled={ativos === 0} onClick={aoLimpar}>
              Limpar
            </button>
            <button type="button" className="botao" onClick={fechar}>
              Ver {resultados} {resultados === 1 ? 'projeto' : 'projetos'}
            </button>
          </footer>
        </motion.div>
      </dialog>
    </>
  )
}
