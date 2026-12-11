// Vitrine do site: a tabela `projects`. É pública. Não confundir com `trabalhos`, a gestão privada.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAvisar } from '../componentes/Avisos'
import { SITE } from '../lib/enderecos'
import { novoId } from '../lib/formatos'
import type { ImagemPronta } from '../lib/imagem'
import { supabase } from '../lib/supabase'

const BUCKET = 'portfolio-images'

export interface ProjetoVitrine {
  id: string
  title: string
  description: string
  url: string
  image_url: string
  visible: boolean
  position: number
}

/** O que o formulário edita. */
export type Rascunho = Pick<ProjetoVitrine, 'title' | 'description' | 'url' | 'image_url' | 'visible'>

// Os mesmos limites que o banco confere.
export const LIMITES = { titulo: 80, descricao: 600, link: 500 }

export const VAZIO: Rascunho = { title: '', description: '', url: '', image_url: '', visible: true }

export function validar(r: Rascunho): Partial<Record<'title' | 'description' | 'url', string>> {
  const erros: Partial<Record<'title' | 'description' | 'url', string>> = {}
  if (!r.title.trim()) erros.title = 'Dê um nome ao projeto'
  if (r.description.trim().length > LIMITES.descricao) erros.description = `No máximo ${LIMITES.descricao} letras`
  if (!/^https:\/\/\S+$/i.test(r.url.trim())) erros.url = 'O link precisa começar com https://'
  else if (r.url.trim().length > LIMITES.link) erros.url = `No máximo ${LIMITES.link} letras`
  return erros
}

/** As imagens antigas são caminhos do site ("imagens/..."): precisam do endereço do site para abrir daqui. */
export const enderecoDaImagem = (guardado: string) =>
  guardado.startsWith('imagens/') ? `${SITE}/${guardado}` : guardado

export function enderecoSemProtocolo(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url.replace(/^https?:\/\//i, '')
  }
}

interface SalvarPedido {
  /** Sem `id`, é um projeto novo. */
  id?: string
  rascunho: Rascunho
  imagemNova: ImagemPronta | null
}

interface Contexto {
  carregado: boolean
  falhou: boolean
  projetos: ProjetoVitrine[]
  recarregar: () => Promise<void>
  alternarVisivel: (id: string) => void
  /** Põe os projetos na ordem dada. */
  reordenar: (ids: string[]) => void
  salvar: (pedido: SalvarPedido) => Promise<string>
  apagar: (id: string) => Promise<void>
}

const ValorContexto = createContext<Contexto | null>(null)

export function ProvedorPortfolio({ children }: { children: ReactNode }) {
  const avisar = useAvisar()
  const [projetos, setProjetos] = useState<ProjetoVitrine[]>([])
  const [carregado, setCarregado] = useState(false)
  const [falhou, setFalhou] = useState(false)
  // Cópia sempre atual, para as ações não usarem uma lista velha.
  const atual = useRef<ProjetoVitrine[]>([])
  // As gravações vão uma de cada vez, na ordem em que foram pedidas.
  const fila = useRef(Promise.resolve())

  const aplicar = useCallback((lista: ProjetoVitrine[]) => {
    atual.current = lista
    setProjetos(lista)
  }, [])

  const recarregar = useCallback(async () => {
    setFalhou(false)
    const { data, error } = await supabase.from('projects').select('*').order('position')
    if (error) {
      console.error(error)
      setFalhou(true)
      return
    }
    aplicar(data as ProjetoVitrine[])
    setCarregado(true)
  }, [aplicar])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const acoes = useMemo(() => {
    /** Grava logo atrás da tela. Se falhar, avisa e volta a mostrar o que está no banco. */
    function gravarDepois(operacao: () => PromiseLike<{ error: unknown }>, sucesso?: string) {
      fila.current = fila.current.then(async () => {
        try {
          const { error } = await operacao()
          if (error) throw error
          if (sucesso) avisar(sucesso)
        } catch (erro) {
          console.error(erro)
          avisar('Não foi possível salvar', undefined, true)
          recarregar()
        }
      })
    }

    const completa = (p: ProjetoVitrine) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      url: p.url,
      image_url: p.image_url,
      visible: p.visible,
      position: p.position,
    })

    const alternarVisivel = (id: string) => {
      const projeto = atual.current.find((p) => p.id === id)
      if (!projeto) return
      const visible = !projeto.visible
      aplicar(atual.current.map((p) => (p.id === id ? { ...p, visible } : p)))
      gravarDepois(() => supabase.from('projects').update({ visible }).eq('id', id))
    }

    const reordenar = (ids: string[]) => {
      const antes = new Map(atual.current.map((p) => [p.id, p]))
      const nova = ids
        .filter((id) => antes.has(id))
        .map((id, i) => ({ ...antes.get(id)!, position: i + 1 }))
      aplicar(nova)
      const mudaram = nova.filter((p) => antes.get(p.id)!.position !== p.position)
      if (mudaram.length === 0) return
      // Uma só gravação para a lista toda: ou muda tudo, ou nada.
      gravarDepois(
        () => supabase.from('projects').upsert(mudaram.map(completa), { onConflict: 'id' }),
        'Ordem salva',
      )
    }

    const salvar = async ({ id, rascunho, imagemNova }: SalvarPedido) => {
      await fila.current
      let image_url = rascunho.image_url.trim()
      if (imagemNova) {
        const caminho = `projects/${novoId()}.${imagemNova.extensao}`
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(caminho, imagemNova.blob, { contentType: imagemNova.blob.type, upsert: false })
        if (error) throw new Error('Não foi possível enviar a imagem.')
        image_url = supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl
      }
      const campos = {
        title: rascunho.title.trim(),
        description: rascunho.description.trim(),
        url: rascunho.url.trim(),
        image_url,
        visible: rascunho.visible,
      }

      if (id) {
        const { error } = await supabase.from('projects').update(campos).eq('id', id)
        if (error) throw new Error('Não foi possível salvar o projeto.')
        aplicar(atual.current.map((p) => (p.id === id ? { ...p, ...campos } : p)))
        return id
      }
      // Projeto novo entra no fim da vitrine.
      const novo = { ...campos, id: novoId(), position: Math.max(0, ...atual.current.map((p) => p.position)) + 1 }
      const { error } = await supabase.from('projects').insert(novo)
      if (error) throw new Error('Não foi possível salvar o projeto.')
      aplicar([...atual.current, novo])
      return novo.id
    }

    const apagar = async (id: string) => {
      await fila.current
      const { error } = await supabase.from('projects').delete().eq('id', id)
      if (error) throw new Error('Não foi possível apagar o projeto.')
      aplicar(atual.current.filter((p) => p.id !== id))
    }

    return { alternarVisivel, reordenar, salvar, apagar }
  }, [aplicar, avisar, recarregar])

  const valor = useMemo<Contexto>(
    () => ({ carregado, falhou, projetos, recarregar, ...acoes }),
    [carregado, falhou, projetos, recarregar, acoes],
  )

  return <ValorContexto.Provider value={valor}>{children}</ValorContexto.Provider>
}

export function usePortfolio() {
  const valor = useContext(ValorContexto)
  if (!valor) throw new Error('usePortfolio precisa estar dentro de ProvedorPortfolio')
  return valor
}
