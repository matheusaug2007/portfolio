import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Marca } from '../componentes/Marca'
import { entrada } from '../lib/movimento'
import { supabase } from '../lib/supabase'

export function Entrar() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setErro('')
    setEnviando(true)
    // Dando certo, quem troca de tela é o aviso de sessão em main.tsx.
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    setEnviando(false)
    if (error) setErro(error.code === 'invalid_credentials' ? 'E-mail ou senha incorretos' : 'Não foi possível entrar')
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <motion.input
          {...em(3)}
          className="campo"
          type="password"
          placeholder="Senha"
          aria-label="Senha"
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
        />
        {erro && (
          <p className="entrar-erro" role="alert">
            {erro}
          </p>
        )}
        <motion.button {...em(4)} type="submit" className="botao" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </motion.button>
      </motion.form>
    </main>
  )
}
