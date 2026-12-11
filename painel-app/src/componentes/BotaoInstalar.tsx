import { Download, Share } from 'lucide-react'
import { useInstalar } from '../lib/instalar'
import { useAvisar } from './Avisos'

export function BotaoInstalar() {
  const { jeito, abrirJanela } = useInstalar()
  const avisar = useAvisar()
  if (!jeito) return null

  return jeito === 'janela' ? (
    <button type="button" className="botao" onClick={abrirJanela}>
      <Download size={18} /> Instalar aplicativo
    </button>
  ) : (
    <button
      type="button"
      className="botao"
      onClick={() => avisar('No Safari: Compartilhar → Adicionar à Tela de Início')}
    >
      <Share size={18} /> Instalar no iPhone
    </button>
  )
}
