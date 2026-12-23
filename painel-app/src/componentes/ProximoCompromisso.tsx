import { useEffect, useState } from 'react'
import { useDados } from '../dados/Dados'
import type { Item } from '../lib/agenda'
import { diasAte, hoje, moeda, porExtenso } from '../lib/formatos'
import { SEM_TIPO, tipoDoItem } from '../lib/tiposLembrete'

function faltam(dia: string, horario: string | null, agora: Date) {
  const dias = diasAte(dia)
  if (dias === 1) return 'Amanhã'
  if (dias > 1) return `Em ${dias} dias`
  if (!horario) return 'Hoje'
  const [hora, minuto] = horario.split(':').map(Number)
  const minutos = hora * 60 + minuto - (agora.getHours() * 60 + agora.getMinutes())
  if (minutos <= 0) return 'Agora'
  if (minutos < 60) return `Em ${minutos} min`
  const horas = Math.round(minutos / 60)
  return horas === 1 ? 'Em 1 hora' : `Em ${horas} horas`
}

export function ProximoCompromisso({ itens, aoEscolher }: { itens: Item[]; aoEscolher: (dia: string) => void }) {
  const { lembretes, tiposLembrete } = useDados()
  // A contagem ("em 2 horas") anda sozinha.
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const relogio = setInterval(() => setAgora(new Date()), 60_000)
    return () => clearInterval(relogio)
  }, [])

  // Só os lembretes têm horário; o resto vale o dia todo.
  const horarios = new Map(lembretes.map((l) => [`l${l.id}`, l.horario]))
  const horarioDe = (item: Item) => horarios.get(item.chave) ?? null
  const relogio = agora.toTimeString().slice(0, 5)
  const ordem = (item: Item) => `${item.data} ${horarioDe(item) ?? '99'}`
  // O mais próximo que ainda não passou. No mesmo dia, o que tem horário vem antes.
  const [proximo] = itens
    .filter((item) => {
      if (!item.data || item.data < hoje()) return false
      const horario = horarioDe(item)
      return item.data > hoje() || !horario || horario >= relogio
    })
    .sort((a, b) => ordem(a).localeCompare(ordem(b)))

  if (!proximo?.data) return null

  const dia = proximo.data
  const horario = horarioDe(proximo)
  const tipo = tipoDoItem(proximo, tiposLembrete)
  const titulo =
    proximo.tipo === 'lembrete'
      ? proximo.projeto
      : proximo.tipo === 'cobranca'
        ? `Receber ${moeda(proximo.valor ?? 0)} · ${proximo.projeto}`
        : proximo.tipo === 'conta'
          ? `Pagar ${moeda(proximo.valor ?? 0)} · ${proximo.projeto}`
          : proximo.tipo === 'acerto'
            ? `Acertar ${moeda(proximo.valor ?? 0)} · ${proximo.projeto}`
            : `${proximo.texto} · ${proximo.projeto}`
  const quandoEm = diasAte(dia) === 0 ? 'hoje' : diasAte(dia) === 1 ? 'amanhã' : porExtenso(dia)

  return (
    <button type="button" className="destaque proximo" onClick={() => aoEscolher(dia)}>
      <span className="destaque-topo">
        <span className="destaque-quando">{faltam(dia, horario, agora)}</span>
        <span className="proximo-tipo">
          <i style={{ background: tipo?.cor ?? SEM_TIPO }} />
          {[tipo?.nome, horario ? `${quandoEm} às ${horario}` : quandoEm].filter(Boolean).join(' · ')}
        </span>
      </span>
      <strong>{titulo}</strong>
    </button>
  )
}
