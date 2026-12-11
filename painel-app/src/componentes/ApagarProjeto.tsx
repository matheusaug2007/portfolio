import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useDados } from '../dados/Dados'
import type { Trabalho } from '../dados/tipos'
import { enderecoDaLista } from '../lib/ultimaLista'
import { useAvisar } from './Avisos'
import { Confirmar } from './Confirmar'

export function ApagarProjeto({ trabalho }: { trabalho: Trabalho }) {
  const { cobrancas, conversas, apagarTrabalho, atualizarTrabalho } = useDados()
  const navegar = useNavigate()
  const avisar = useAvisar()
  const [aberto, setAberto] = useState(false)

  // O banco não deixa apagar projeto com cobrança, para não perder o histórico de dinheiro.
  const temCobranca = cobrancas.some((c) => c.trabalho_id === trabalho.id)
  const temConversa = conversas.some((c) => c.trabalho_id === trabalho.id)
  const arquivado = trabalho.status === 'arquivado'

  function confirmar() {
    setAberto(false)
    if (temCobranca) {
      if (arquivado) return
      const antes = trabalho.status
      atualizarTrabalho(trabalho.id, { status: 'arquivado' })
      avisar('Projeto arquivado', () => atualizarTrabalho(trabalho.id, { status: antes }))
      return
    }
    navegar(enderecoDaLista(), { replace: true })
    apagarTrabalho(trabalho.id)
    avisar('Projeto apagado')
  }

  return (
    <>
      <button type="button" className="botao botao-contorno botao-apagar" onClick={() => setAberto(true)}>
        <Trash2 size={18} /> Apagar projeto
      </button>
      <Confirmar
        aberto={aberto}
        titulo={
          temCobranca
            ? 'Projeto com cobrança não pode ser apagado'
            : temConversa
              ? `Apagar “${trabalho.nome}” e as conversas dele?`
              : `Apagar “${trabalho.nome}”?`
        }
        confirmar={temCobranca ? (arquivado ? 'Entendi' : 'Arquivar') : 'Apagar'}
        cancelar="Cancelar"
        perigo={!temCobranca}
        aoConfirmar={confirmar}
        aoCancelar={() => setAberto(false)}
      />
    </>
  )
}
