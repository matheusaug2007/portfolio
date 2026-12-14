import { useSyncExternalStore } from 'react'

// O mesmo corte do CSS: abaixo de 900px a navegação é a barra de baixo.
const consulta = window.matchMedia('(max-width: 899px)')

function assinar(avisar: () => void) {
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

export const useCelular = () => useSyncExternalStore(assinar, () => consulta.matches)
