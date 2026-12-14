import { Plus, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAvisar } from '../componentes/Avisos'
import { Calendario } from '../componentes/Calendario'
import { Expansivel } from '../componentes/Expansivel'
import { FormularioLembrete } from '../componentes/FormularioLembrete'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { LinhaLembrete } from '../componentes/LinhaLembrete'
import { useDados } from '../dados/Dados'
import { montarAgenda } from '../lib/agenda'
import { hoje, porExtenso, urgencia } from '../lib/formatos'
import { entrada } from '../lib/movimento'

// Volta no mesmo dia depois de abrir um projeto.
let ultimoDia = ''

export function TelaCalendario() {
  const { trabalhos, cobrancas, lembretes, criarLembrete } = useDados()
  const avisar = useAvisar()
  // O Início abre o calendário direto no dia do lembrete (?dia=2026-12-20).
  const [busca] = useSearchParams()
  const pedido = busca.get('dia') ?? ''
  const [dia, setDia] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(pedido) ? pedido : ultimoDia || hoje()))
  const [criando, setCriando] = useState(false)

  const itens = montarAgenda(trabalhos, cobrancas)
  const marcas = new Map<string, string[]>()
  for (const { data } of [...itens, ...lembretes.filter((l) => !l.feito)]) {
    if (data) marcas.set(data, [...(marcas.get(data) ?? []), urgencia(data)])
  }
  const doDia = itens.filter((item) => item.data === dia)
  // Sem horário primeiro (vale o dia todo), depois em ordem de horário.
  const lembretesDoDia = lembretes
    .filter((l) => l.data === dia)
    .sort((a, b) => (a.horario ?? '').localeCompare(b.horario ?? ''))

  return (
    <>
      <header className="topo">
        <h1>Calendário</h1>
      </header>

      <div className="calendario-tela">
        <Calendario
          selecionado={dia}
          marcas={marcas}
          aoEscolher={(novo) => {
            ultimoDia = novo
            setDia(novo)
            setCriando(false)
          }}
        />

        <section className="agenda agenda-dia">
          <header className="bloco-topo">
            <h2>{porExtenso(dia)}</h2>
            <button
              type="button"
              className="redondo mais-menos"
              aria-label={criando ? 'Fechar' : 'Novo lembrete'}
              aria-expanded={criando}
              onClick={() => setCriando(!criando)}
            >
              {criando ? <X size={18} /> : <Plus size={18} />}
            </button>
          </header>

          <Expansivel aberto={criando}>
            <FormularioLembrete
              key={dia}
              inicial={{ titulo: '', data: dia, horario: null, anotacao: '', trabalho_id: null }}
              aoSalvar={(campos) => {
                criarLembrete({ ...campos, feito: false })
                setCriando(false)
                avisar(campos.data === dia ? 'Lembrete salvo' : `Lembrete salvo em ${porExtenso(campos.data)}`)
              }}
            />
          </Expansivel>

          {doDia.length === 0 && lembretesDoDia.length === 0 && !criando && <p className="vazio-linha">Nada neste dia</p>}

          {lembretesDoDia.length > 0 && (
            <ul className="lembretes">
              {lembretesDoDia.map((lembrete) => (
                <li key={lembrete.id}>
                  <LinhaLembrete lembrete={lembrete} />
                </li>
              ))}
            </ul>
          )}

          <ul>
            {doDia.map((item, i) => (
              <motion.li key={`${dia}-${item.chave}`} variants={entrada} custom={i} initial="fora" animate="dentro">
                <LinhaAgenda item={item} />
              </motion.li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
