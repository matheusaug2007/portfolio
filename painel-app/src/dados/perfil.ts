// Somente o que o site já publica (index.html). O repositório é público:
// não acrescente endereço, documentos nem dados bancários.

// Separado como no site, para dificultar a coleta por robôs.
const email = ['matheus.augusto5117', 'gmail.com'].join('@')

export const PERFIL = {
  nome: 'Matheus Augusto',
  atuacao: 'Dev Web Freelancer',
  formacao: 'ADS · Unicesumar',
  // Endereço completo: um caminho relativo quebra quando se abre /painel sem a barra final.
  foto: `${import.meta.env.BASE_URL}foto.jpeg`,
  sobre:
    'Estudante de Análise e Desenvolvimento de Sistemas na Unicesumar e desenvolvedor web freelancer. Minha missão é traduzir as necessidades de um negócio em interfaces bonitas, rápidas e que transmitam profissionalismo.',
  telefone: '(44) 99907-1031',
  email,
  whatsapp: 'https://wa.me/5544999071031',
  site: 'https://www.matheuscode.dev.br/',
  github: 'https://github.com/matheusaug2007',
  linkedin: 'https://www.linkedin.com/in/matheus-augusto-lopes-201a08351',
  tecnologias: ['HTML5', 'CSS3', 'JavaScript', 'PHP', 'SQL', 'Supabase'],
  vitrine: [
    { nome: 'Senna Tech', link: 'https://sennatechh.netlify.app' },
    { nome: 'Sites Seguros', link: 'https://identificacaodesitesseguros.netlify.app/' },
    { nome: 'Ore Comigo', link: 'https://pedidosorecomigo.vercel.app/?tenant=wavemandaguari' },
  ],
}
