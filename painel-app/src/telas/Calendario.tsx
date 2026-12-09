import { motion } from 'motion/react'
import { useState } from 'react'
import { Calendario } from '../componentes/Calendario'
import { LinhaAgenda } from '../componentes/LinhaAgenda'
import { useDados } from '../dados/Dados'
import { montarAgenda } from '../lib/agenda'
import { hoje, porExtenso, urgencia } from '../lib/formatos'
import { entrada } from '../lib/movimento'

// Volta no mesmo dia depois de abrir um projeto.
let ultimoDia = ''

export function TelaCalendario() {
  const { trabalhos, cobrancas } = useDados()
  const [dia, setDia] = useState(() => ultimoDia || hoje())

  const itens = montarAgenda(trabalhos, cobrancas)
  const marcas = new Map<string, string[]>()
  for (const { data } of itens) {
    if (data) marcas.set(data, [...(marcas.get(data) ?? []), urgencia(data)])
  }
  const doDia = itens.filter((item) => item.data === dia)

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
          }}
        />

        <section className="agenda agenda-dia">
          <h2>{porExtenso(dia)}</h2>
          {doDia.length === 0 && <p className="vazio-linha">Nada neste dia</p>}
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
