// Perfil e vitrine do site, lidos e gravados nas tabelas que o site já usa:
// site_content (textos), skills (tecnologias) e projects (vitrine). Nada é renomeado.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { trocarNome } from '../lib/contato'
import { novoId } from '../lib/formatos'
import type { ImagemPronta } from '../lib/imagem'
import { supabase } from '../lib/supabase'

const BUCKET = 'portfolio-images'

export interface Perfil {
  nome: string
  atuacao: string
  formacao: string
  sobre1: string
  sobre2: string
  /** Só números, com 55 na frente, como o site usa. */
  whatsapp: string
  email: string
  github: string
  linkedin: string
  /** Como está no banco: endereço completo ou "imagens/...". */
  foto: string
}

export interface Tecnologia {
  id: string
  name: string
  visible: boolean
  position: number
}

export interface Vitrine {
  id: string
  title: string
  url: string
  visible: boolean
  position: number
}

// Cada informação mora num só lugar: a mesma linha que o site lê.
const CAMPOS: Record<keyof Perfil, { chave: string; rotulo: string }> = {
  nome: { chave: 'nome', rotulo: 'Perfil: nome' },
  atuacao: { chave: 'about_fact2_value', rotulo: 'Sobre: quadro 2, texto' },
  formacao: { chave: 'about_fact1_value', rotulo: 'Sobre: quadro 1, texto' },
  sobre1: { chave: 'about_p1', rotulo: 'Sobre: parágrafo 1' },
  sobre2: { chave: 'about_p2', rotulo: 'Sobre: parágrafo 2' },
  whatsapp: { chave: 'whatsapp_number', rotulo: 'WhatsApp: número' },
  email: { chave: 'contact_email', rotulo: 'Contato: e-mail' },
  github: { chave: 'github_url', rotulo: 'GitHub: link' },
  linkedin: { chave: 'linkedin_url', rotulo: 'LinkedIn: link' },
  foto: { chave: 'about_photo_url', rotulo: 'Sobre: foto' },
}

// Textos do site que carregam o nome e são atualizados junto com ele.
const TEXTOS_COM_NOME = ['about_title', 'footer_copy']

interface Linha {
  key: string
  label: string
  value: string
  sort: number
}

interface Estado {
  perfil: Perfil
  linhas: Map<string, Linha>
  tecnologias: Tecnologia[]
  vitrine: Vitrine[]
}

export interface PedidoDeSalvar {
  perfil: Perfil
  fotoNova: ImagemPronta | null
  /** A lista final, na ordem. Quem não tem `id` é nova. */
  tecnologias: { id?: string; name: string }[]
}

interface Contexto {
  carregado: boolean
  falhou: boolean
  perfil: Perfil | null
  tecnologias: Tecnologia[]
  vitrine: Vitrine[]
  salvar: (pedido: PedidoDeSalvar) => Promise<{ trocouNome: boolean }>
  recarregar: () => Promise<void>
}

/** A foto antiga é um caminho do site ("imagens/..."): precisa da barra para abrir daqui. */
export const enderecoDaFoto = (guardado: string) =>
  guardado.startsWith('imagens/') ? `/${guardado}` : guardado

async function buscar(): Promise<Estado> {
  const chaves = [...Object.values(CAMPOS).map((c) => c.chave), ...TEXTOS_COM_NOME]
  const [conteudo, tecnologias, vitrine] = await Promise.all([
    supabase.from('site_content').select('key,label,value,sort').in('key', chaves),
    supabase.from('skills').select('id,name,visible,position').order('position'),
    supabase.from('projects').select('id,title,url,visible,position').order('position'),
  ])
  const erro = conteudo.error ?? tecnologias.error ?? vitrine.error
  if (erro) throw erro

  const linhas = new Map((conteudo.data as Linha[]).map((l) => [l.key, l]))
  const perfil = Object.fromEntries(
    (Object.keys(CAMPOS) as (keyof Perfil)[]).map((campo) => [campo, linhas.get(CAMPOS[campo].chave)?.value ?? '']),
  ) as unknown as Perfil
  return { perfil, linhas, tecnologias: tecnologias.data as Tecnologia[], vitrine: vitrine.data as Vitrine[] }
}

const ValorContexto = createContext<Contexto | null>(null)

export function ProvedorPerfil({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado | null>(null)
  const [falhou, setFalhou] = useState(false)

  const recarregar = useCallback(async () => {
    setFalhou(false)
    try {
      setEstado(await buscar())
    } catch (erro) {
      console.error(erro)
      setFalhou(true)
    }
  }, [])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const salvar = useCallback(
    async ({ perfil: novo, fotoNova, tecnologias: lista }: PedidoDeSalvar) => {
      if (!estado) throw new Error('Os dados ainda não carregaram.')
      const { perfil: atual, linhas } = estado

      // A foto vai primeiro: se o envio falhar, nada mais é gravado.
      let foto = novo.foto
      if (fotoNova) {
        const caminho = `perfil/${novoId()}.${fotoNova.extensao}`
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(caminho, fotoNova.blob, { contentType: fotoNova.blob.type, upsert: false })
        if (error) throw new Error('Não foi possível enviar a foto.')
        foto = supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl
      }
      const final = { ...novo, foto }

      const linha = (chave: string, rotulo: string, value: string): Linha => ({
        key: chave,
        label: linhas.get(chave)?.label ?? rotulo,
        value,
        sort: linhas.get(chave)?.sort ?? 0,
      })

      const mudancas: Linha[] = (Object.keys(CAMPOS) as (keyof Perfil)[])
        .filter((campo) => final[campo] !== atual[campo])
        .map((campo) => linha(CAMPOS[campo].chave, CAMPOS[campo].rotulo, final[campo]))

      // Trocou o nome: os textos que o citam acompanham.
      const trocouNome = final.nome !== atual.nome
      if (trocouNome) {
        for (const chave of TEXTOS_COM_NOME) {
          const existente = linhas.get(chave)
          const texto = existente && trocarNome(existente.value, atual.nome, final.nome)
          if (existente && texto !== existente.value) mudancas.push({ ...existente, value: texto! })
        }
      }

      // Uma só gravação: ou entra tudo, ou nada.
      if (mudancas.length > 0) {
        const { error } = await supabase.from('site_content').upsert(mudancas, { onConflict: 'key' })
        if (error) throw new Error('Não foi possível salvar os dados.')
      }

      const mantidas = new Set(lista.flatMap((t) => (t.id ? [t.id] : [])))
      const removidas = estado.tecnologias.filter((t) => !mantidas.has(t.id)).map((t) => t.id)
      if (removidas.length > 0) {
        const { error } = await supabase.from('skills').delete().in('id', removidas)
        if (error) throw new Error('Não foi possível remover as tecnologias.')
      }
      const ultima = Math.max(0, ...estado.tecnologias.map((t) => t.position))
      const novas = lista.filter((t) => !t.id).map((t, i) => ({ name: t.name, position: ultima + 1 + i }))
      if (novas.length > 0) {
        const { error } = await supabase.from('skills').insert(novas)
        if (error) throw new Error('Não foi possível adicionar as tecnologias.')
      }

      await recarregar()
      return { trocouNome }
    },
    [estado, recarregar],
  )

  const valor = useMemo<Contexto>(
    () => ({
      carregado: estado !== null,
      falhou,
      perfil: estado?.perfil ?? null,
      tecnologias: estado?.tecnologias ?? [],
      vitrine: estado?.vitrine ?? [],
      salvar,
      recarregar,
    }),
    [estado, falhou, salvar, recarregar],
  )

  return <ValorContexto.Provider value={valor}>{children}</ValorContexto.Provider>
}

export function usePerfil() {
  const valor = useContext(ValorContexto)
  if (!valor) throw new Error('usePerfil precisa estar dentro de ProvedorPerfil')
  return valor
}
