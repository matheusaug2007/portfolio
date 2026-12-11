import { useCallback } from 'react'
import { useBeforeUnload, useBlocker } from 'react-router'
import { Confirmar } from './Confirmar'

/**
 * Com alterações sem salvar, trocar de tela ou fechar a página pede confirmação.
 * `liberado` deixa a própria tela sair logo depois de salvar ou apagar, sem perguntar.
 */
export function AvisoAoSair({ sujo, liberado }: { sujo: boolean; liberado?: { current: boolean } }) {
  const bloqueio = useBlocker(() => sujo && !liberado?.current)
  useBeforeUnload(
    useCallback(
      (evento: BeforeUnloadEvent) => {
        if (sujo) evento.preventDefault()
      },
      [sujo],
    ),
  )

  return (
    <Confirmar
      aberto={bloqueio.state === 'blocked'}
      titulo="Sair sem salvar?"
      confirmar="Sair sem salvar"
      cancelar="Continuar editando"
      perigo
      aoConfirmar={() => bloqueio.proceed?.()}
      aoCancelar={() => bloqueio.reset?.()}
    />
  )
}
