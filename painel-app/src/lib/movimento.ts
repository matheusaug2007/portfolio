// Movimentos adaptados do Watermelon UI (só o movimento, mais curto e discreto).
import type { Transition, Variants } from 'motion/react'

/** Indicador das abas (Continuous Tabs). */
export const MOLA_ABA: Transition = { type: 'spring', stiffness: 380, damping: 30, mass: 0.9 }

/** Dia marcado no calendário (Subscription Calendar). */
export const MOLA_DIA: Transition = { type: 'spring', stiffness: 420, damping: 28, mass: 0.6 }

/** Abrir e fechar blocos (Expand Details). */
export const MOLA_ABRIR: Transition = { type: 'spring', duration: 0.35, bounce: 0 }

/** Mês seguinte entra pela direita, anterior pela esquerda. */
export const deslize: Variants = {
  chega: (direcao: number) => ({ x: direcao * 40, opacity: 0 }),
  fica: { x: 0, opacity: 1 },
  sai: (direcao: number) => ({ x: direcao * -40, opacity: 0 }),
}

const MOLA_ENTRADA: Transition = { type: 'spring', duration: 0.35, bounce: 0.1 }

/** Entrada em sequência (Filter Disclosure). `ordem` é a posição na fila. */
export const entrada: Variants = {
  fora: { opacity: 0, y: 10 },
  dentro: (ordem: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { ...MOLA_ENTRADA, delay: Math.min(ordem, 8) * 0.03 },
  }),
}
