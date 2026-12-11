import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useVisitas } from '../dados/visitas'
import { resumir } from '../lib/visitas'

/** Resumo de 7 dias no Início, que abre a tela de visitas (no celular é o caminho até ela). */
export function ChamadaVisitas() {
  const { registros } = useVisitas()
  const semana = registros && resumir(registros, 7)
  const maior = Math.max(1, ...(semana?.tempo.map((b) => b.pessoas) ?? []))
  const chamaram = semana?.caminho[3].pessoas ?? 0

  return (
    <Link to="/visitas" className="vis-chamada">
      <span>
        <strong>
          {!semana
            ? 'Visitas do site'
            : semana.pessoas === 1 ? '1 visita nesta semana' : `${semana.pessoas} visitas nesta semana`}
        </strong>
        <small>
          {chamaram === 0 ? 'Ver de onde vieram e o que fizeram' : chamaram === 1 ? '1 pessoa chamou você' : `${chamaram} pessoas chamaram você`}
        </small>
      </span>
      {semana && semana.pessoas > 0 && (
        <span className="vis-mini" aria-hidden="true">
          {semana.tempo.map((b) => (
            <i key={b.completo} style={{ height: `${Math.max(8, (b.pessoas / maior) * 100)}%` }} />
          ))}
        </span>
      )}
      <ArrowRight size={18} />
    </Link>
  )
}
