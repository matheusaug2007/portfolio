import { RotateCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SITE } from '../lib/enderecos'

interface Props {
  /** Os textos como estão na tela agora, mesmo sem salvar. */
  textos: Record<string, string>
  /** O campo em edição: o site rola até ele. */
  foco: string
}

// No computador o site é desenhado nesta largura e reduzido para caber.
const LARGURA_COMPUTADOR = 1280
const CELULAR_ATE = 600

/**
 * O próprio site dentro de uma moldura, usando o modo prévia do content.js: ele só aceita
 * mensagens do painel e só troca texto na tela, sem gravar nada.
 */
export function PreviaSite({ textos, foco }: Props) {
  const quadro = useRef<HTMLIFrameElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const [tamanho, setTamanho] = useState({ largura: 0, altura: 0 })
  const [pronto, setPronto] = useState(false)
  const [versao, setVersao] = useState(0)

  const atual = useRef({ textos, foco })
  atual.current = { textos, foco }

  const mandar = useCallback((mensagem: unknown) => {
    quadro.current?.contentWindow?.postMessage(mensagem, SITE)
  }, [])

  useEffect(() => {
    const elemento = area.current
    if (!elemento) return
    const observador = new ResizeObserver(([entrada]) =>
      setTamanho({ largura: entrada.contentRect.width, altura: entrada.contentRect.height }),
    )
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  // O site avisa quando carregou. Só vale o aviso vindo desta moldura e do endereço do site.
  useEffect(() => {
    function aoReceber(evento: MessageEvent) {
      if (evento.origin !== SITE || evento.source !== quadro.current?.contentWindow) return
      if ((evento.data as { type?: string } | null)?.type !== 'preview-ready') return
      setPronto(true)
      mandar({ type: 'preview-content', content: atual.current.textos })
      if (atual.current.foco) mandar({ type: 'preview-focus', key: atual.current.foco })
    }
    window.addEventListener('message', aoReceber)
    return () => window.removeEventListener('message', aoReceber)
  }, [mandar])

  // Espera um instante de digitação antes de redesenhar.
  useEffect(() => {
    if (!pronto) return
    const espera = setTimeout(() => mandar({ type: 'preview-content', content: textos }), 150)
    return () => clearTimeout(espera)
  }, [textos, pronto, mandar])

  useEffect(() => {
    if (pronto && foco) mandar({ type: 'preview-focus', key: foco })
  }, [foco, pronto, mandar])

  const celular = tamanho.largura < CELULAR_ATE
  const largura = celular ? tamanho.largura : LARGURA_COMPUTADOR
  const escala = celular || !tamanho.largura ? 1 : tamanho.largura / LARGURA_COMPUTADOR

  return (
    <div className="previa">
      <button
        type="button"
        className="redondo previa-recarregar"
        aria-label="Recarregar a prévia"
        onClick={() => {
          setPronto(false)
          setVersao((v) => v + 1)
        }}
      >
        <RotateCw size={16} />
      </button>
      <div ref={area} className="previa-area">
        {tamanho.largura > 0 && (
          <iframe
            key={versao}
            ref={quadro}
            src={`${SITE}/`}
            title="Prévia do site"
            style={{ width: largura, height: tamanho.altura / escala, transform: `scale(${escala})` }}
          />
        )}
      </div>
    </div>
  )
}
