// Para o botão de voltar do projeto devolver a lista com os mesmos filtros.
let filtros = ''

export function guardarLista(novos: string) {
  filtros = novos
}

export const enderecoDaLista = () => (filtros ? `/projetos?${filtros}` : '/projetos')
