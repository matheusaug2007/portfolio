import { ArrowRight, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { useDados } from '../dados/Dados'
import { daSemana } from '../lib/contas'
import { hoje, moeda } from '../lib/formatos'

/** Resumo das contas da semana no Início, que abre Minhas contas (no celular é o caminho até ela). */
export function ChamadaContas() {
  const { contas } = useDados()
  const { valor, atrasadas } = daSemana(contas, hoje())

  return (
    <Link to="/contas" className="vis-chamada minhas-chamada">
      <Wallet size={20} className="minhas-chamada-icone" />
      <span>
        <strong>
          {valor > 0 ? `${moeda(valor)} para pagar nesta semana` : 'Nada para pagar nesta semana'}
        </strong>
        <small className={atrasadas > 0 ? 'prazo atrasado' : undefined}>
          {atrasadas === 0 ? 'Ver contas e acertos' : atrasadas === 1 ? '1 conta atrasada' : `${atrasadas} contas atrasadas`}
        </small>
      </span>
      <ArrowRight size={18} />
    </Link>
  )
}
