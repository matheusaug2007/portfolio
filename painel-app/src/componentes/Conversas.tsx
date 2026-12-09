import { Plus, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { useDados } from '../dados/Dados'
import type { Trabalho } from '../dados/tipos'
import { dataCurta, hoje } from '../lib/formatos'
import { entrada } from '../lib/movimento'
import { useAvisar } from './Avisos'
import { Expansivel } from './Expansivel'
import { SeletorData, type Atalho } from './SeletorData'

const ATALHOS_CONVERSA: Atalho[] = [
  { rotulo: 'Hoje', dias: 0 },
  { rotulo: 'Ontem', dias: -1 },
]

export function Conversas({ trabalho }: { trabalho: Trabalho }) {
  const { conversas, criarConversa } = useDados()
  const avisar = useAvisar()
  const [abrindo, setAbrindo] = useState(false)
  const [anotacao, setAnotacao] = useState('')
  const [data, setData] = useState<string | null>(hoje)

  const lista = conversas
    .filter(
      (c) =>
        c.trabalho_id === trabalho.id ||
        (!c.trabalho_id && trabalho.cliente_id && c.cliente_id === trabalho.cliente_id),
    )
    .sort((a, b) => b.data.localeCompare(a.data))

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (!anotacao.trim()) return
    criarConversa({
      trabalho_id: trabalho.id,
      cliente_id: trabalho.cliente_id,
      data: data ?? hoje(),
      anotacao: anotacao.trim(),
    })
    setAnotacao('')
    setAbrindo(false)
    avisar('Anotação salva')
  }

  return (
    <section className="bloco">
      <header className="bloco-topo">
        <h2>Conversas</h2>
        <button
          type="button"
          className="redondo mais-menos"
          aria-label={abrindo ? 'Fechar' : 'Nova anotação'}
          aria-expanded={abrindo}
          onClick={() => setAbrindo(!abrindo)}
        >
          {abrindo ? <X size={18} /> : <Plus size={18} />}
        </button>
      </header>

      <Expansivel aberto={abrindo}>
        <form className="gaveta" onSubmit={salvar}>
          <textarea
            className="campo"
            rows={3}
            placeholder="O que foi conversado"
            aria-label="Anotação"
            value={anotacao}
            onChange={(e) => setAnotacao(e.target.value)}
            autoFocus
          />
          <SeletorData nome="Dia" valor={data} atalhos={ATALHOS_CONVERSA} aoMudar={setData} />
          <button type="submit" className="botao" disabled={!anotacao.trim()}>
            Salvar anotação
          </button>
        </form>
      </Expansivel>

      {lista.length === 0 && !abrindo && <p className="vazio-linha">Nenhuma conversa</p>}

      <ol className="historico">
        {lista.map((conversa, i) => (
          <motion.li key={conversa.id} variants={entrada} custom={i} initial="fora" animate="dentro">
            <time dateTime={conversa.data}>{dataCurta(conversa.data)}</time>
            <p>{conversa.anotacao}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}
