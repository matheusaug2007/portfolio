import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useId, useState } from 'react'
import { celulasDoMes, hoje, nomeDoMes, porExtenso, somarMeses } from '../lib/formatos'
import { deslize, MOLA_DIA } from '../lib/movimento'

export interface Marca {
  cor: string
  texto: string
}

interface Props {
  selecionado: string | null
  aoEscolher: (dia: string) => void
  /** O que há em cada dia: um ponto por item e, no calendário grande, o título. */
  marcas?: Map<string, Marca[]>
  /** No computador, mostra os títulos dentro de cada dia. */
  grande?: boolean
}

/** Quantos títulos cabem num dia; o resto vira "+2". */
const TITULOS = 2

export function Calendario({ selecionado, aoEscolher, marcas, grande }: Props) {
  const grupo = useId()
  const [vista, setVista] = useState({ mes: (selecionado ?? hoje()).slice(0, 7), direcao: 0, dia: selecionado })
  const { mes, direcao } = vista
  const irPara = (novo: string, dia = vista.dia) => setVista({ mes: novo, direcao: novo > mes ? 1 : -1, dia })

  // O dia escolhido mudou por fora (o cartão do próximo compromisso): mostra o mês dele.
  if (selecionado !== vista.dia) {
    const novo = selecionado?.slice(0, 7) ?? mes
    if (novo === mes) setVista({ ...vista, dia: selecionado })
    else irPara(novo, selecionado)
  }

  return (
    <div className={grande ? 'calendario calendario-grande' : 'calendario'}>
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
                const doDia = marcas?.get(dia) ?? []
                const itens = doDia.length === 1 ? '1 item' : `${doDia.length} itens`
                return (
                  <button
                    key={dia}
                    type="button"
                    className={dia === hoje() ? 'dia dia-hoje' : 'dia'}
                    aria-pressed={dia === selecionado}
                    aria-label={doDia.length ? `${porExtenso(dia)}, ${itens}` : porExtenso(dia)}
                    onClick={() => aoEscolher(dia)}
                  >
                    {dia === selecionado && (
                      <motion.span layoutId={`marcado-${mes}`} className="dia-marcado" transition={MOLA_DIA} />
                    )}
                    <span className="dia-numero">{Number(dia.slice(8))}</span>
                    {doDia.length > 0 && (
                      <span className="dia-pontos">
                        {doDia.slice(0, 3).map((marca, j) => (
                          <i key={j} style={{ background: marca.cor }} />
                        ))}
                      </span>
                    )}
                    {grande && doDia.length > 0 && (
                      <span className="dia-titulos" aria-hidden="true">
                        {doDia.slice(0, TITULOS).map((marca, j) => (
                          <span key={j} style={{ background: marca.cor }}>
                            {marca.texto}
                          </span>
                        ))}
                        {doDia.length > TITULOS && <small>+{doDia.length - TITULOS}</small>}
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
