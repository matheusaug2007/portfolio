import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Trabalho, Verificacao } from '../dados/tipos'
import { lerResposta } from '../lib/formatos'
import { useAvisar } from './Avisos'
import { GraficoResposta } from './Grafico'

export const ROTULO: Record<string, string> = {
  ok: 'No ar',
  atencao: 'Atenção',
  erro: 'Fora do ar',
  sem_dados: 'Sem dados',
}

const ROTULO_DEPLOY: Record<Verificacao['estado'], string> = {
  ok: 'Deploy publicado',
  atencao: 'Deploy em andamento',
  erro: 'Deploy com falha',
  sem_dados: 'Deploy sem dados',
}

/** Último deploy do projeto. O texto vem pronto da função que confere. */
export function LinhaDeploy({ deploy }: { deploy: Verificacao }) {
  return (
    <p className={`linha-deploy ${deploy.estado}`}>
      <span className={`ponto ${deploy.estado}`} role="img" aria-label={ROTULO_DEPLOY[deploy.estado]} />
      <span>{deploy.detalhe || ROTULO_DEPLOY[deploy.estado]}</span>
    </p>
  )
}

/** Data e hora de uma verificação, no formato dd/mm, hh:mm. */
export const horaDaConferencia = (quando: string) =>
  new Date(quando).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

export function BotaoConferir() {
  const { conferirAgora } = useDados()
  const avisar = useAvisar()
  const [conferindo, setConferindo] = useState(false)

  async function conferir() {
    setConferindo(true)
    const deu = await conferirAgora()
    setConferindo(false)
    avisar(deu ? 'Sites conferidos' : 'Não foi possível conferir', undefined, !deu)
  }

  return (
    <button type="button" className="texto-botao" onClick={conferir} disabled={conferindo}>
      <RefreshCw size={15} /> {conferindo ? 'Conferindo…' : 'Conferir agora'}
    </button>
  )
}

/** Selo curto para o cartão do projeto. Nada aparece se o projeto não é monitorado. */
export function SeloSite({ trabalho }: { trabalho: Trabalho }) {
  const { verificacoes } = useDados()
  if (!trabalho.monitorar) return null
  const site = verificacoes.find((v) => v.trabalho_id === trabalho.id && v.tipo === 'site')
  const estado = site?.estado ?? 'sem_dados'
  return (
    <span className={`selo-site ${estado}`} title={site?.detalhe || undefined}>
      <span className={`ponto ${estado}`} />
      {ROTULO[estado]}
    </span>
  )
}

/** Bloco Manutenção do detalhe do projeto, com o botão de conferir na hora. */
export function Manutencao({ trabalho }: { trabalho: Trabalho }) {
  const { verificacoes } = useDados()
  const site = verificacoes.find((v) => v.trabalho_id === trabalho.id && v.tipo === 'site')
  const deploy = verificacoes.find((v) => v.trabalho_id === trabalho.id && v.tipo === 'deploy')

  return (
    <section className="bloco">
      <header className="bloco-topo">
        <h2>Manutenção</h2>
        <BotaoConferir />
      </header>
      {!trabalho.monitorar ? (
        <p className="vazio-linha">Monitoramento desligado neste projeto</p>
      ) : !site ? (
        <p className="vazio-linha">Ainda não conferido</p>
      ) : (
        <>
          <p className="manutencao-linha">
            <span className={`ponto ${site.estado}`} />
            <strong>{ROTULO[site.estado]}</strong>
            <span>{lerResposta(site.detalhe).frase}</span>
            <small>{horaDaConferencia(site.verificado_em)}</small>
          </p>
          {deploy && <LinhaDeploy deploy={deploy} />}
          <GraficoResposta trabalhoId={trabalho.id} estado={site.estado} grande />
        </>
      )}
    </section>
  )
}
