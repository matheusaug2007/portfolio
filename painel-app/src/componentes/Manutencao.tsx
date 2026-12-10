import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Trabalho } from '../dados/tipos'
import { useAvisar } from './Avisos'

const ROTULO: Record<string, string> = {
  ok: 'No ar',
  atencao: 'Atenção',
  erro: 'Fora do ar',
  sem_dados: 'Sem dados',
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
  const { verificacoes, conferirAgora } = useDados()
  const avisar = useAvisar()
  const [conferindo, setConferindo] = useState(false)
  const site = verificacoes.find((v) => v.trabalho_id === trabalho.id && v.tipo === 'site')

  async function conferir() {
    setConferindo(true)
    const deu = await conferirAgora()
    setConferindo(false)
    avisar(deu ? 'Sites conferidos' : 'Não foi possível conferir', undefined, !deu)
  }

  return (
    <section className="bloco">
      <header className="bloco-topo">
        <h2>Manutenção</h2>
        <button type="button" className="texto-botao" onClick={conferir} disabled={conferindo}>
          <RefreshCw size={15} /> {conferindo ? 'Conferindo…' : 'Conferir agora'}
        </button>
      </header>
      {!trabalho.monitorar ? (
        <p className="vazio-linha">Monitoramento desligado neste projeto</p>
      ) : !site ? (
        <p className="vazio-linha">Ainda não conferido</p>
      ) : (
        <p className="manutencao-linha">
          <span className={`ponto ${site.estado}`} />
          <strong>{ROTULO[site.estado]}</strong>
          <span>{site.detalhe}</span>
          <small>
            {new Date(site.verificado_em).toLocaleString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </small>
        </p>
      )}
    </section>
  )
}
