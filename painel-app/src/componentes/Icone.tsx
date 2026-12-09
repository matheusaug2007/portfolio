import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Camera,
  Church,
  Code,
  Croissant,
  Database,
  Folder,
  Globe,
  GraduationCap,
  LayoutTemplate,
  Mail,
  ShoppingBag,
  Smartphone,
  Stethoscope,
  Store,
  User,
  Users,
  Utensils,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { Tipo, Trabalho } from '../dados/tipos'

// A chave é o que fica gravado no projeto.
const ICONES: Record<string, { nome: string; desenho: LucideIcon }> = {
  pasta: { nome: 'Pasta', desenho: Folder },
  maleta: { nome: 'Maleta', desenho: Briefcase },
  site: { nome: 'Site', desenho: Globe },
  celular: { nome: 'Celular', desenho: Smartphone },
  codigo: { nome: 'Código', desenho: Code },
  banco: { nome: 'Banco de dados', desenho: Database },
  modelo: { nome: 'Modelo', desenho: LayoutTemplate },
  loja: { nome: 'Loja', desenho: Store },
  compras: { nome: 'Compras', desenho: ShoppingBag },
  padaria: { nome: 'Padaria', desenho: Croissant },
  comida: { nome: 'Comida', desenho: Utensils },
  agenda: { nome: 'Agenda', desenho: CalendarDays },
  dinheiro: { nome: 'Dinheiro', desenho: Wallet },
  saude: { nome: 'Saúde', desenho: Stethoscope },
  ferramenta: { nome: 'Ferramenta', desenho: Wrench },
  carta: { nome: 'Carta', desenho: Mail },
  foto: { nome: 'Foto', desenho: Camera },
  pessoa: { nome: 'Pessoa', desenho: User },
  pessoas: { nome: 'Pessoas', desenho: Users },
  igreja: { nome: 'Igreja', desenho: Church },
  estudo: { nome: 'Estudo', desenho: GraduationCap },
  livro: { nome: 'Livro', desenho: BookOpen },
}

const POR_TIPO: Record<Tipo, string> = {
  cliente: 'maleta',
  profissional: 'maleta',
  pessoal: 'pessoa',
  faculdade: 'estudo',
  igreja: 'igreja',
  modelo: 'modelo',
}

type ComIcone = Pick<Trabalho, 'icone' | 'tipos'>

/** Sem ícone escolhido, vale o do primeiro tipo. */
const chaveDe = ({ icone, tipos }: ComIcone) =>
  ICONES[icone] ? icone : tipos.length > 0 ? POR_TIPO[tipos[0]] : 'pasta'

/** A cor do fundo é a do status. */
export function Icone({ trabalho, grande }: { trabalho: Trabalho; grande?: boolean }) {
  const Desenho = ICONES[chaveDe(trabalho)].desenho
  return (
    <span className={`icone ${trabalho.status} ${grande ? 'icone-grande' : ''}`} aria-hidden="true">
      <Desenho size={grande ? 28 : 22} />
    </span>
  )
}

export function SeletorIcone({ projeto, aoTocar }: { projeto: ComIcone; aoTocar: (chave: string) => void }) {
  const marcado = chaveDe(projeto)

  return (
    <div className="icones" role="group" aria-label="Ícone">
      {Object.entries(ICONES).map(([chave, { nome, desenho: Desenho }]) => (
        <button
          key={chave}
          type="button"
          aria-label={nome}
          title={nome}
          aria-pressed={chave === marcado}
          onClick={() => aoTocar(chave)}
        >
          <Desenho size={20} />
        </button>
      ))}
    </div>
  )
}
