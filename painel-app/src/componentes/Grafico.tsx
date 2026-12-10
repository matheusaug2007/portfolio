import { motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useRef } from 'react'
import { useDados } from '../dados/Dados'
import type { Verificacao } from '../dados/tipos'
import { segundos } from '../lib/formatos'

/** Tempo de resposta dos últimos 7 dias. Desenha da esquerda para a direita ao entrar na tela. */
export function GraficoResposta({
  trabalhoId,
  estado,
  grande,
}: {
  trabalhoId: string
  estado: Verificacao['estado']
  grande?: boolean
}) {
  const { historico } = useDados()
  const area = useRef<HTMLDivElement>(null)
  const visivel = useInView(area, { once: true, amount: 0.6 })
  const parado = useReducedMotion()
  const degrade = useId()

  // Sem resposta não tem tempo de resposta: o valor gravado nesses casos é só o tempo até desistir.
  const pontos = historico
    .filter((h) => h.trabalho_id === trabalhoId && h.valor !== null && !(h.estado === 'erro' && !h.detalhe.startsWith('HTTP')))
    .map((h) => ({ quando: Date.parse(h.verificado_em), ms: Number(h.valor) }))
  const classe = grande ? 'grafico grafico-grande' : 'grafico'

  if (pontos.length < 2) return <div className={`${classe} grafico-vazio`}>coletando histórico…</div>

  const inicio = pontos[0].quando
  const duracao = pontos[pontos.length - 1].quando - inicio || 1
  const menor = Math.min(...pontos.map((p) => p.ms))
  const maior = Math.max(...pontos.map((p) => p.ms))
  // A base é zero, para uma variação pequena não parecer um pico.
  const teto = maior * 1.15 || 1
  const linha = pontos
    .map((p, i) => `${i ? 'L' : 'M'}${(((p.quando - inicio) / duracao) * 100).toFixed(2)} ${(100 - (p.ms / teto) * 100).toFixed(2)}`)
    .join(' ')

  return (
    <figure className={`grafico-figura ${estado}`}>
      <div ref={area} className={classe}>
        <motion.svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Tempo de resposta nos últimos 7 dias, entre ${segundos(menor)} e ${segundos(maior)}`}
          initial={parado ? false : { clipPath: 'inset(0 100% 0 0)' }}
          animate={parado || visivel ? { clipPath: 'inset(0 0% 0 0)' } : undefined}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          <defs>
            <linearGradient id={degrade} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="grafico-cor" stopOpacity="0.28" />
              <stop offset="1" className="grafico-cor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${linha} L100 100 L0 100 Z`} fill={`url(#${degrade})`} />
          <path d={linha} className="grafico-linha" vectorEffect="non-scaling-stroke" />
        </motion.svg>
      </div>
      <figcaption>
        <span>Tempo de resposta em 7 dias</span>
        <span>{menor === maior ? segundos(maior) : `de ${segundos(menor)} a ${segundos(maior)}`}</span>
      </figcaption>
    </figure>
  )
}
