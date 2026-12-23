import { User } from 'lucide-react'
import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ChamadaContas } from '../componentes/ChamadaContas'
import { ChamadaVisitas } from '../componentes/ChamadaVisitas'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { Numero } from '../componentes/Numero'
import { Sites } from '../componentes/Sites'
import { useDados } from '../dados/Dados'
import { agrupar, montarAgenda, type Item } from '../lib/agenda'
import { moeda, quando, urgencia } from '../lib/formatos'
import { entrada } from '../lib/movimento'
import { enderecoDaFoto, usePerfil } from '../perfil/Perfil'

const NUMEROS = [
  { status: 'ativo', nome: 'Ativos' },
  { status: 'pausado', nome: 'Pausados' },
  { status: 'finalizado', nome: 'Finalizados' },
] as const

export function Inicio() {
  const { trabalhos, cobrancas, lembretes, contas, acertos } = useDados()

  // O mais urgente vira o destaque e não se repete na agenda.
  const [destaque, ...resto] = montarAgenda(trabalhos, cobrancas, lembretes, contas, acertos)
  const total = cobrancas.filter((c) => !c.pago_em).reduce((soma, c) => soma + c.valor, 0)
  const totalTexto = moeda(total)
  const { perfil } = usePerfil()

  return (
    <>
      <header className="topo">
        <h1>Início</h1>
        {/* Só no celular: no computador a Conta está no menu lateral. */}
        <Link to="/conta" className="topo-conta" aria-label="Conta">
          {perfil?.foto ? (
            <img src={enderecoDaFoto(perfil.foto)} alt="" width="40" height="40" />
          ) : (
            <User size={20} />
          )}
        </Link>
      </header>

      {destaque && <Destaque item={destaque} />}

      <div className="numeros">
        {NUMEROS.map(({ status, nome }) => (
          <Link key={status} to={`/projetos?status=${status}`}>
            <span>
              <span className={`ponto ${status}`} />
              {nome}
            </span>
            <strong>
              <Numero texto={String(trabalhos.filter((t) => t.status === status).length)} />
            </strong>
          </Link>
        ))}
        <Link to="/projetos?receber=1">
          <span>A receber</span>
          <strong style={{ '--letras': totalTexto.length } as CSSProperties}>
            <Numero texto={totalTexto} />
          </strong>
        </Link>
      </div>

      <ChamadaContas />

      <ChamadaVisitas />

      <Sites />

      {!destaque && <p className="vazio-linha">Nada pendente</p>}

      {agrupar(resto).map((grupo) => (
        <section key={grupo.nome} className="agenda">
          <h2 className={grupo.nome === 'Atrasado' ? 'prazo atrasado' : undefined}>{grupo.nome}</h2>
          <ul>
            {grupo.itens.map((item) => (
              <motion.li
                key={item.chave}
                variants={entrada}
                custom={resto.indexOf(item)}
                initial="fora"
                animate="dentro"
              >
                <LinhaAgenda item={item} />
              </motion.li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function Destaque({ item }: { item: Item }) {
  // No lembrete o título é o que importa; horário e projeto ficam em cima, pequenos.
  const lembrete = item.tipo === 'lembrete'
  const verbo = item.tipo === 'conta' ? 'Pagar' : item.tipo === 'acerto' ? 'Acertar' : 'Receber'
  const titulo = item.valor ? `${verbo} ${moeda(item.valor)}` : lembrete ? item.projeto : item.texto

  return (
    <Link to={item.destino} className="destaque">
      <span className="destaque-topo">
        <span className={item.data ? `destaque-quando ${urgencia(item.data)}` : 'destaque-quando'}>
          {item.data ? quando(item.data) : 'Sem prazo'}
        </span>
        <span>{lembrete ? item.texto : item.projeto}</span>
      </span>
      <strong>{titulo}</strong>
    </Link>
  )
}
