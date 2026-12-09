import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useId, useState } from 'react'
import { celulasDoMes, hoje, nomeDoMes, porExtenso, somarMeses } from '../lib/formatos'
import { deslize, MOLA_DIA } from '../lib/movimento'

interface Props {
  selecionado: string | null
  aoEscolher: (dia: string) => void
  /** Um ponto por item do dia. O texto é a classe do ponto. */
  marcas?: Map<string, string[]>
}

export function Calendario({ selecionado, aoEscolher, marcas }: Props) {
  const grupo = useId()
  const [{ mes, direcao }, setVista] = useState({ mes: (selecionado ?? hoje()).slice(0, 7), direcao: 0 })
  const irPara = (novo: string) => setVista({ mes: novo, direcao: novo > mes ? 1 : -1 })

  return (
    <div className="calendario">
      <div className="calendario-topo">
        <strong aria-live="polite">{nomeDoMes(mes)}</strong>
        <button
          type="button"
          className="texto-botao"
          onClick={() => {
            irPara(hoje().slice(0, 7))
            aoEscolher(hoje())
          }}
        >
          Hoje
        </button>
        <button type="button" className="redondo" aria-label="Mês anterior" onClick={() => irPara(somarMeses(mes, -1))}>
          <ChevronLeft size={18} />
        </button>
        <button type="button" className="redondo" aria-label="Próximo mês" onClick={() => irPara(somarMeses(mes, 1))}>
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="calendario-semana" aria-hidden="true">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((letra, i) => (
          <span key={i}>{letra}</span>
        ))}
      </div>

      <LayoutGroup id={grupo}>
        <div className="calendario-janela">
          <AnimatePresence mode="popLayout" initial={false} custom={direcao}>
            <motion.div
              key={mes}
              className="calendario-grade"
              custom={direcao}
              variants={deslize}
              initial="chega"
              animate="fica"
              exit="sai"
              transition={MOLA_DIA}
            >
              {celulasDoMes(mes).map((dia, i) => {
                if (!dia) return <span key={i} />
                const pontos = marcas?.get(dia) ?? []
                const itens = pontos.length === 1 ? '1 item' : `${pontos.length} itens`
                return (
                  <button
                    key={dia}
                    type="button"
                    className={dia === hoje() ? 'dia dia-hoje' : 'dia'}
                    aria-pressed={dia === selecionado}
                    aria-label={pontos.length ? `${porExtenso(dia)}, ${itens}` : porExtenso(dia)}
                    onClick={() => aoEscolher(dia)}
                  >
                    {dia === selecionado && (
                      <motion.span layoutId={`marcado-${mes}`} className="dia-marcado" transition={MOLA_DIA} />
                    )}
                    <span className="dia-numero">{Number(dia.slice(8))}</span>
                    {pontos.length > 0 && (
                      <span className="dia-pontos">
                        {pontos.slice(0, 3).map((classe, j) => (
                          <i key={j} className={classe} />
                        ))}
                      </span>
                    )}
                  </button>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </div>
  )
}
