import { Plus, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAvisar } from '../componentes/Avisos'
import { Calendario, type Marca } from '../componentes/Calendario'
import { EditorTipos } from '../componentes/EditorTipos'
import { Expansivel } from '../componentes/Expansivel'
import { FormularioLembrete } from '../componentes/FormularioLembrete'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { LinhaLembrete } from '../componentes/LinhaLembrete'
import { ProximoCompromisso } from '../componentes/ProximoCompromisso'
import { useDados } from '../dados/Dados'
import { montarAgenda, type Item } from '../lib/agenda'
import { hoje, moeda, porExtenso } from '../lib/formatos'
import { entrada } from '../lib/movimento'
import { SEM_TIPO, tipoDoItem } from '../lib/tiposLembrete'

// Volta no mesmo dia depois de abrir um projeto.
let ultimoDia = ''

export function TelaCalendario() {
  const { trabalhos, cobrancas, lembretes, contas, acertos, tiposLembrete, criarLembrete } = useDados()
  const avisar = useAvisar()
  // O Início abre o calendário direto no dia do lembrete (?dia=2026-12-20).
  const [busca] = useSearchParams()
  const pedido = busca.get('dia') ?? ''
  const [dia, setDia] = useState(() => (/^\d{4}-\d{2}-\d{2}$/.test(pedido) ? pedido : ultimoDia || hoje()))
  const [criando, setCriando] = useState(false)
  const [editando, setEditando] = useState(false)
  const lado = useRef<HTMLElement>(null)

  function escolher(novo: string) {
    ultimoDia = novo
    setDia(novo)
    setCriando(false)
    setEditando(false)
  }

  function alternarEdicao() {
    setEditando(!editando)
    // Em tela estreita o painel fica abaixo do mês: rola até ele.
    if (!editando && window.matchMedia('(max-width: 1199px)').matches) {
      lado.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const itens = montarAgenda(trabalhos, cobrancas, [], contas, acertos)
  const tudo = montarAgenda(trabalhos, cobrancas, lembretes, contas, acertos)

  // O que aparece dentro de cada dia do mês, com a cor do tipo.
  const horarios = new Map(lembretes.map((l) => [`l${l.id}`, l.horario]))
  const titulo = (item: Item) => {
    if (item.tipo === 'lembrete') return [horarios.get(item.chave), item.projeto].filter(Boolean).join(' ')
    if (item.tipo === 'cobranca' || item.tipo === 'conta' || item.tipo === 'acerto') {
      return `${moeda(item.valor ?? 0)} · ${item.projeto}`
    }
    return item.tipo === 'passo' ? item.texto : `Entrega · ${item.projeto}`
  }
  const marcas = new Map<string, Marca[]>()
  for (const item of tudo) {
    if (!item.data) continue
    const marca = { cor: tipoDoItem(item, tiposLembrete)?.cor ?? SEM_TIPO, texto: titulo(item) }
    marcas.set(item.data, [...(marcas.get(item.data) ?? []), marca])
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
        <button type="button" className="botao botao-contorno botao-pequeno" onClick={alternarEdicao}>
          {editando ? 'Voltar ao dia' : 'Editar'}
        </button>
      </header>

      <ProximoCompromisso itens={tudo} aoEscolher={escolher} />

      <div className="calendario-tela">
        <Calendario grande selecionado={dia} marcas={marcas} aoEscolher={escolher} />

        <section ref={lado} className="agenda agenda-dia">
          <header className="bloco-topo">
            <h2>{editando ? 'Seus tipos' : porExtenso(dia)}</h2>
            {!editando && (
              <button
                type="button"
                className="redondo mais-menos"
                aria-label={criando ? 'Fechar' : 'Novo lembrete'}
                aria-expanded={criando}
                onClick={() => setCriando(!criando)}
              >
                {criando ? <X size={18} /> : <Plus size={18} />}
              </button>
            )}
          </header>

          {editando ? (
            <EditorTipos />
          ) : (
            <>
              <Expansivel aberto={criando}>
                <FormularioLembrete
                  key={dia}
                  inicial={{ titulo: '', data: dia, horario: null, anotacao: '', trabalho_id: null, tipo_id: null }}
                  aoSalvar={(campos) => {
                    criarLembrete({ ...campos, feito: false })
                    setCriando(false)
                    avisar(campos.data === dia ? 'Lembrete salvo' : `Lembrete salvo em ${porExtenso(campos.data)}`)
                  }}
                />
              </Expansivel>

              {doDia.length === 0 && lembretesDoDia.length === 0 && !criando && (
                <p className="vazio-linha">Nada neste dia</p>
              )}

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
            </>
          )}
        </section>
      </div>
    </>
  )
}
