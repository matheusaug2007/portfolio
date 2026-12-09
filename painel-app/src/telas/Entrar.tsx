import { motion } from 'motion/react'
import type { FormEvent } from 'react'
import { Marca } from '../componentes/Marca'
import { entrada } from '../lib/movimento'

export function Entrar({ entrar }: { entrar: () => void }) {
  function enviar(evento: FormEvent) {
    evento.preventDefault()
    entrar() // Fase 1: sem verificação. O login de verdade chega na fase 2.
  }

  const em = (ordem: number) => ({ variants: entrada, custom: ordem * 2 })

  return (
    <main className="entrar">
      <motion.form onSubmit={enviar} initial="fora" animate="dentro">
        <motion.div {...em(0)}>
          <Marca />
        </motion.div>
        <motion.h1 {...em(1)}>Painel</motion.h1>
        <motion.input
          {...em(2)}
          className="campo"
          type="email"
          placeholder="E-mail"
          aria-label="E-mail"
          autoComplete="username"
        />
        <motion.input
          {...em(3)}
          className="campo"
          type="password"
          placeholder="Senha"
          aria-label="Senha"
          autoComplete="current-password"
        />
        <motion.button {...em(4)} type="submit" className="botao">
          Entrar
        </motion.button>
      </motion.form>
    </main>
  )
}
