import { Bell, CircleDollarSign, CornerDownRight, Flag, HandCoins, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { useDados } from '../dados/Dados'
import type { Item } from '../lib/agenda'
import { diaEMes, moeda, urgencia } from '../lib/formatos'
import { tipoDoItem } from '../lib/tiposLembrete'

const MARCAS = {
  passo: { Icone: CornerDownRight, nome: 'Próximo passo' },
  prazo: { Icone: Flag, nome: 'Prazo' },
  cobranca: { Icone: CircleDollarSign, nome: 'Cobrança' },
  lembrete: { Icone: Bell, nome: 'Lembrete' },
  conta: { Icone: Wallet, nome: 'Conta' },
  acerto: { Icone: HandCoins, nome: 'Acerto' },
}

export function LinhaAgenda({ item }: { item: Item }) {
  const { Icone, nome } = MARCAS[item.tipo]
  const tipo = tipoDoItem(item, useDados().tiposLembrete)

  return (
    <Link to={item.destino} className={`item item-${item.tipo}`}>
      {item.data ? (
        <time className={`item-data prazo ${urgencia(item.data)}`} dateTime={item.data}>
          {diaEMes(item.data)}
        </time>
      ) : (
        <span className="item-data">—</span>
      )}
      <Icone size={16} role="img" aria-label={nome} style={tipo && { color: tipo.cor }} />
      <strong className="item-projeto">{item.projeto}</strong>
      <span className="item-texto">{item.texto}</span>
      {item.valor !== undefined && <strong className="item-valor">{moeda(item.valor)}</strong>}
    </Link>
  )
}
