// Os textos do site que dá para editar, por parte da página. A `chave` é a linha em
// site_content e nunca aparece na tela. Parágrafos do Sobre, formação, atuação, contatos
// e foto ficam na Conta: cada informação é editada num lugar só.

export interface CampoDeTexto {
  chave: string
  nome: string
  /** Para campos que ainda não têm linha no banco: o texto que o site já mostra. */
  padrao?: string
  longo?: boolean
  /** Aceita destaque em algumas palavras (marcadas com |barras| no banco). */
  destaque?: boolean
}

export interface Parte {
  valor: string
  nome: string
  campos: CampoDeTexto[]
}

export const PARTES: Parte[] = [
  {
    valor: 'inicio',
    nome: 'Início',
    campos: [
      { chave: 'hero_greet', nome: 'Saudação acima do nome', padrao: 'Olá, eu sou o' },
      { chave: 'intro_line1', nome: 'Frase de abertura, linha 1', padrao: 'E eu vim' },
      { chave: 'intro_line2', nome: 'Frase de abertura, linha 2', padrao: 'te mostrar' },
      { chave: 'intro_line3', nome: 'Frase de abertura, linha 3', padrao: 'um pouco de mim' },
      { chave: 'nav_home', nome: 'Nome no menu' },
    ],
  },
  {
    valor: 'sobre',
    nome: 'Sobre',
    campos: [
      { chave: 'about_label', nome: 'Etiqueta acima do título' },
      { chave: 'about_title', nome: 'Título' },
      { chave: 'about_skills_title', nome: 'Título das tecnologias' },
      { chave: 'about_fact1_label', nome: 'Título do quadro de formação' },
      { chave: 'about_fact2_label', nome: 'Título do quadro de atuação' },
      { chave: 'about_more', nome: 'Botão para ler mais (celular)' },
      { chave: 'about_less', nome: 'Botão para ler menos (celular)' },
      { chave: 'manifesto_text', nome: 'Frase em destaque', longo: true, destaque: true },
      { chave: 'nav_about', nome: 'Nome no menu' },
    ],
  },
  {
    valor: 'projetos',
    nome: 'Projetos',
    campos: [
      { chave: 'projects_label', nome: 'Etiqueta acima do título' },
      { chave: 'projects_title', nome: 'Título' },
      { chave: 'projects_end_title', nome: 'Chamada no fim dos projetos', longo: true, destaque: true },
      { chave: 'projects_end_text', nome: 'Texto da chamada', longo: true },
      { chave: 'projects_end_btn', nome: 'Botão da chamada' },
      { chave: 'nav_projects', nome: 'Nome no menu' },
    ],
  },
  {
    valor: 'contato',
    nome: 'Contato',
    campos: [
      { chave: 'contact_label', nome: 'Etiqueta acima do título' },
      { chave: 'contact_title', nome: 'Título' },
      { chave: 'contact_pitch', nome: 'Convite', longo: true },
      { chave: 'contact_btn', nome: 'Botão do WhatsApp' },
      { chave: 'whatsapp_message', nome: 'Mensagem que chega pelo botão', longo: true },
      {
        chave: 'whatsapp_float_message',
        nome: 'Mensagem que chega pelo botão flutuante',
        padrao: 'Olá, Matheus! Gostaria de fazer um orçamento.',
        longo: true,
      },
      { chave: 'nav_contact', nome: 'Nome no menu' },
    ],
  },
  {
    valor: 'rodape',
    nome: 'Rodapé',
    campos: [
      { chave: 'footer_tagline', nome: 'Frase do rodapé' },
      { chave: 'footer_copy', nome: 'Direitos autorais', longo: true, destaque: true },
    ],
  },
]

export const MAXIMO_TEXTO = 2000

/** Põe ou tira o destaque do trecho selecionado. Devolve null se não houver seleção. */
export function alternarDestaque(texto: string, inicio: number, fim: number) {
  let trecho = texto.slice(inicio, fim)
  // Espaços nas pontas ficam de fora do destaque.
  inicio += trecho.length - trecho.trimStart().length
  fim -= trecho.length - trecho.trimEnd().length
  trecho = texto.slice(inicio, fim)
  if (!trecho || trecho.includes('\n')) return null
  const antes = texto.slice(0, inicio)
  const depois = texto.slice(fim)
  // Já destacado, com as barras por fora ou dentro da seleção: tira.
  if (antes.endsWith('|') && depois.startsWith('|')) return antes.slice(0, -1) + trecho + depois.slice(1)
  if (trecho.length > 1 && trecho.startsWith('|') && trecho.endsWith('|')) return antes + trecho.slice(1, -1) + depois
  if (trecho.includes('|')) return null
  return `${antes}|${trecho}|${depois}`
}
