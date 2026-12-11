import { motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { AbasPortfolio } from '../componentes/AbasPortfolio'
import { useAvisar } from '../componentes/Avisos'
import { Interruptor } from '../componentes/Interruptor'
import { Marca } from '../componentes/Marca'
import { entrada } from '../lib/movimento'
import { supabase } from '../lib/supabase'

interface Secao {
  chave: string
  nome: string
  visivel: boolean
}

// Nomes curtos para a tela. Uma seção nova no banco aparece com o nome que tiver lá.
const NOMES: Record<string, string> = {
  marquee: 'Faixa de tecnologias',
  about: 'Sobre mim',
  about_facts: 'Formação e atuação',
  about_skills: 'Tecnologias do Sobre',
  manifesto: 'Frase em destaque',
  projects: 'Projetos',
  contact: 'Contato',
}
const DENTRO_DE: Record<string, string> = { about_facts: 'about', about_skills: 'about' }
// Na ordem em que aparecem no site.
const ORDEM = ['about', 'about_facts', 'about_skills', 'marquee', 'manifesto', 'projects', 'contact']
// Não existe mais no site: ligar ou desligar não mudaria nada.
const FORA = new Set(['hero_terminal'])

const posicao = (chave: string) => (ORDEM.indexOf(chave) + 1 || ORDEM.length + 1)

export function TelaSecoes() {
  const avisar = useAvisar()
  const [secoes, setSecoes] = useState<Secao[] | null>(null)
  const [falhou, setFalhou] = useState(false)

  const carregar = useCallback(async () => {
    setFalhou(false)
    const { data, error } = await supabase.from('secoes').select('chave,nome,visivel')
    if (error) {
      console.error(error)
      return setFalhou(true)
    }
    setSecoes(
      (data as Secao[]).filter((s) => !FORA.has(s.chave)).sort((a, b) => posicao(a.chave) - posicao(b.chave)),
    )
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const marcar = (chave: string, visivel: boolean) =>
    setSecoes((lista) => lista && lista.map((s) => (s.chave === chave ? { ...s, visivel } : s)))

  async function mudar(secao: Secao, visivel: boolean, comDesfazer = true) {
    marcar(secao.chave, visivel)
    const { error } = await supabase.from('secoes').update({ visivel }).eq('chave', secao.chave)
    if (error) {
      console.error(error)
      marcar(secao.chave, !visivel)
      return avisar('Não foi possível salvar', undefined, true)
    }
    const nome = NOMES[secao.chave] ?? secao.nome
    avisar(
      visivel ? `${nome}: no site` : `${nome}: escondida`,
      comDesfazer ? () => mudar(secao, !visivel, false) : undefined,
    )
  }

  return (
    <>
      <header className="topo">
        <h1>Portfólio</h1>
      </header>
      <AbasPortfolio />

      {!secoes ? (
        falhou ? (
          <div className="vazio" role="alert">
            <h2>Não foi possível carregar</h2>
            <button type="button" className="botao" onClick={carregar}>
              Tentar de novo
            </button>
          </div>
        ) : (
          <div className="espera" role="status" aria-label="Carregando">
            <Marca />
          </div>
        )
      ) : (
        <ul className="lista-estreita secoes">
          {secoes.map((secao, i) => {
            const mae = DENTRO_DE[secao.chave]
            // Dentro de uma seção escondida, a de dentro também não aparece.
            const apagada = !secao.visivel || (mae && secoes.some((s) => s.chave === mae && !s.visivel))
            return (
              <motion.li
                key={secao.chave}
                className={['secao', mae && 'secao-dentro', apagada && 'oculta'].filter(Boolean).join(' ')}
                variants={entrada}
                custom={i}
                initial="fora"
                animate="dentro"
              >
                <span>{NOMES[secao.chave] ?? secao.nome}</span>
                <Interruptor
                  ligado={secao.visivel}
                  aoMudar={(visivel) => mudar(secao, visivel)}
                  rotulo={`Mostrar no site: ${NOMES[secao.chave] ?? secao.nome}`}
                />
              </motion.li>
            )
          })}
        </ul>
      )}
    </>
  )
}
