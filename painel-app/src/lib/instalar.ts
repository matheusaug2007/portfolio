// "Instalar no celular". No Android e no computador o navegador deixa abrir a janela de
// instalação; no iPhone não existe isso, e só dá para ensinar o caminho.
import { useSyncExternalStore } from 'react'

interface PedidoDeInstalacao extends Event {
  prompt: () => Promise<void>
}

let pedido: PedidoDeInstalacao | null = null
const ouvintes = new Set<() => void>()
const avisarOuvintes = () => ouvintes.forEach((ouvinte) => ouvinte())

// O navegador avisa uma vez, logo que a página abre: precisa guardar.
window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault()
  pedido = evento as PedidoDeInstalacao
  avisarOuvintes()
})
window.addEventListener('appinstalled', () => {
  pedido = null
  avisarOuvintes()
})

const instalado = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true

const noIPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

type Jeito = 'janela' | 'iphone' | null

const jeitoDeInstalar = (): Jeito => (instalado() ? null : pedido ? 'janela' : noIPhone() ? 'iphone' : null)

function inscrever(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/** `null` quando não há o que oferecer (já instalado, ou o navegador não permite). */
export function useInstalar() {
  const jeito = useSyncExternalStore(inscrever, jeitoDeInstalar)
  const abrirJanela = async () => {
    const guardado = pedido
    if (!guardado) return
    // Cada pedido só vale uma vez.
    pedido = null
    await guardado.prompt()
    avisarOuvintes()
  }
  return { jeito, abrirJanela }
}
