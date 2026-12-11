import { ArrowRight, ImageOff, ImagePlus, LoaderCircle, Trash2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { AvisoAoSair } from '../componentes/AvisoAoSair'
import { useAvisar } from '../componentes/Avisos'
import { BarraSalvar, type EstadoSalvar } from '../componentes/BarraSalvar'
import { Campo } from '../componentes/Campo'
import { Confirmar } from '../componentes/Confirmar'
import { Interruptor } from '../componentes/Interruptor'
import { Marca } from '../componentes/Marca'
import { comoEndereco, prepararImagem, tamanhoLegivel, type ImagemPronta } from '../lib/imagem'
import {
  enderecoDaImagem,
  LIMITES,
  usePortfolio,
  validar,
  VAZIO,
  type ProjetoVitrine,
  type Rascunho,
} from '../portfolio/Portfolio'

/** Vindo de um projeto da gestão, só título e link são levados. */
interface Trazido {
  titulo?: string
  link?: string
}

export function ProjetoPortfolio() {
  const { id } = useParams()
  const { carregado, falhou, recarregar, projetos } = usePortfolio()

  if (!carregado) {
    return falhou ? (
      <div className="vazio" role="alert">
        <h2>Não foi possível carregar</h2>
        <button type="button" className="botao" onClick={recarregar}>
          Tentar de novo
        </button>
      </div>
    ) : (
      <div className="espera" role="status" aria-label="Carregando">
        <Marca />
      </div>
    )
  }

  const existente = id === 'novo' ? undefined : projetos.find((p) => p.id === id)
  if (id !== 'novo' && !existente) {
    return (
      <div className="vazio">
        <h1>Projeto não encontrado</h1>
        <Link to="/portfolio" className="botao botao-contorno">
          Ver portfólio
        </Link>
      </div>
    )
  }
  return <Editor key={id} inicial={existente} />
}

const deProjeto = (p: ProjetoVitrine): Rascunho => ({
  title: p.title,
  description: p.description,
  url: p.url,
  image_url: p.image_url,
  visible: p.visible,
})

function Editor({ inicial }: { inicial?: ProjetoVitrine }) {
  const navegar = useNavigate()
  const { state } = useLocation() as { state: Trazido | null }
  const { salvar, apagar } = usePortfolio()
  const avisar = useAvisar()

  // Esta tela guarda o projeto como ele era ao abrir: depois de apagar, a lista muda, mas a tela não.
  const [existente] = useState(inicial)
  const trazido = !existente && state?.titulo !== undefined
  const base = existente ? deProjeto(existente) : VAZIO

  const [texto, setTexto] = useState<Rascunho>(() =>
    existente
      ? deProjeto(existente)
      : // Vindo da gestão começa oculto: o nome de um projeto de cliente não deve ir ao ar sem conferir.
        trazido
        ? { ...VAZIO, title: state?.titulo ?? '', url: state?.link ?? '', visible: false }
        : VAZIO,
  )
  const [imagem, setImagem] = useState<{ pronta: ImagemPronta; previa: string } | null>(null)
  const [erros, setErros] = useState<Partial<Record<keyof Rascunho, string>>>({})
  const [estado, setEstado] = useState<EstadoSalvar>('parado')
  const [preparando, setPreparando] = useState(false)
  const [confirmarApagar, setConfirmarApagar] = useState(false)
  const liberado = useRef(false)
  const escolhaDeImagem = useRef<HTMLInputElement>(null)

  const mudar = <C extends keyof Rascunho>(campo: C, valor: Rascunho[C]) => {
    setTexto((atual) => ({ ...atual, [campo]: valor }))
    // Mexeu no campo: o aviso de erro dele já não vale.
    setErros((atuais) => (atuais[campo] ? { ...atuais, [campo]: undefined } : atuais))
  }

  const mudou = (Object.keys(VAZIO) as (keyof Rascunho)[]).some((campo) => texto[campo] !== base[campo]) || imagem !== null
  const imagemNaTela = imagem?.previa ?? enderecoDaImagem(texto.image_url)

  async function escolherImagem(arquivo: File | undefined) {
    if (!arquivo) return
    setPreparando(true)
    try {
      const pronta = await prepararImagem(arquivo)
      setImagem({ pronta, previa: await comoEndereco(pronta.blob) })
      if (pronta.reduzida) avisar(`Imagem reduzida para ${tamanhoLegivel(pronta.blob.size)}`)
    } catch (erro) {
      avisar((erro as Error).message, undefined, true)
    } finally {
      setPreparando(false)
    }
  }

  async function aoSalvar() {
    const achados = validar(texto)
    setErros(achados)
    if (Object.keys(achados).length > 0) return avisar('Confira os campos marcados', undefined, true)

    setEstado('salvando')
    try {
      await salvar({ id: existente?.id, rascunho: texto, imagemNova: imagem?.pronta ?? null })
      liberado.current = true
      setEstado('salvo')
      avisar(
        !texto.visible
          ? 'Salvo, mas oculto no site.'
          : existente
            ? 'Salvo. O site já mostra a mudança.'
            : 'Adicionado ao portfólio.',
      )
      setTimeout(() => navegar('/portfolio'), 700)
    } catch (erro) {
      setEstado('parado')
      avisar((erro as Error).message || 'Não foi possível salvar', undefined, true)
    }
  }

  async function aoApagar() {
    if (!existente) return
    try {
      await apagar(existente.id)
      liberado.current = true
      setConfirmarApagar(false)
      avisar('Projeto apagado')
      navegar('/portfolio', { replace: true })
    } catch (erro) {
      setConfirmarApagar(false)
      avisar((erro as Error).message, undefined, true)
    }
  }

  return (
    <form
      className="formulario"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (estado === 'parado') aoSalvar()
      }}
    >
      <header className="topo">
        <h1>{existente ? 'Editar projeto' : 'Novo no portfólio'}</h1>
        <Link to="/portfolio" className="redondo" aria-label="Fechar">
          <X size={18} />
        </Link>
      </header>

      <Campo erro={erros.title}>
        <input
          className="campo campo-nome"
          placeholder="Nome do projeto"
          aria-label="Nome do projeto"
          aria-invalid={Boolean(erros.title)}
          maxLength={LIMITES.titulo}
          value={texto.title}
          onChange={(e) => mudar('title', e.target.value)}
          autoFocus={!existente}
        />
      </Campo>

      <Campo erro={erros.url}>
        <input
          className="campo"
          type="url"
          inputMode="url"
          placeholder="https://"
          aria-label="Link do projeto"
          aria-invalid={Boolean(erros.url)}
          maxLength={LIMITES.link}
          value={texto.url}
          onChange={(e) => mudar('url', e.target.value)}
        />
      </Campo>

      <Campo erro={erros.description}>
        <textarea
          className="campo"
          rows={5}
          placeholder="Descrição"
          aria-label="Descrição"
          aria-invalid={Boolean(erros.description)}
          maxLength={LIMITES.descricao}
          value={texto.description}
          onChange={(e) => mudar('description', e.target.value)}
        />
        <span className="contador" aria-hidden="true">
          {texto.description.length}/{LIMITES.descricao}
        </span>
      </Campo>

      <fieldset>
        <legend>Imagem</legend>
        <button
          type="button"
          className="imagem-area"
          disabled={preparando}
          aria-label={imagemNaTela ? 'Trocar imagem' : 'Escolher imagem'}
          onClick={() => escolhaDeImagem.current?.click()}
        >
          {imagemNaTela ? (
            <img src={imagemNaTela} alt="Imagem do projeto" />
          ) : (
            <span className="imagem-vazia">
              <ImagePlus size={28} />
              Escolher imagem
            </span>
          )}
          {preparando && (
            <span className="imagem-carregando">
              <LoaderCircle size={24} className="girar" />
            </span>
          )}
        </button>
        <input
          ref={escolhaDeImagem}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          aria-label="Escolher imagem"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            escolherImagem(arquivo)
          }}
        />
        {imagemNaTela && (
          <div className="imagem-acoes">
            <button type="button" className="texto-botao" onClick={() => escolhaDeImagem.current?.click()}>
              Trocar
            </button>
            <button
              type="button"
              className="texto-botao"
              onClick={() => {
                setImagem(null)
                mudar('image_url', '')
              }}
            >
              Remover
            </button>
          </div>
        )}
      </fieldset>

      <div className="linha-interruptor">
        <Interruptor
          ligado={texto.visible}
          aoMudar={(visivel) => mudar('visible', visivel)}
          rotulo="Visível no site"
          texto="Visível no site"
        />
      </div>

      <section className="bloco">
        <header className="bloco-topo">
          <h2>Prévia</h2>
        </header>
        <article className={texto.visible ? 'vitrine-previa' : 'vitrine-previa oculto'}>
          <div className="vitrine-previa-imagem">
            {imagemNaTela ? <img src={imagemNaTela} alt="" /> : <ImageOff size={26} />}
          </div>
          <h3>{texto.title || 'Nome do projeto'}</h3>
          {texto.description && <p>{texto.description}</p>}
          <span className="vitrine-previa-link">
            Acessar projeto <ArrowRight size={16} />
          </span>
        </article>
      </section>

      {existente && (
        <button type="button" className="botao botao-contorno botao-apagar" onClick={() => setConfirmarApagar(true)}>
          <Trash2 size={18} /> Apagar projeto
        </button>
      )}

      <BarraSalvar
        visivel={!existente || mudou || estado !== 'parado'}
        estado={estado}
        aoSalvar={aoSalvar}
        aoDescartar={() => {
          // Já é o "sair sem salvar": não precisa perguntar de novo.
          liberado.current = true
          navegar('/portfolio')
        }}
      />
      <AvisoAoSair sujo={mudou} liberado={liberado} />
      <Confirmar
        aberto={confirmarApagar}
        titulo={`Apagar “${existente?.title}”?`}
        confirmar="Apagar"
        cancelar="Cancelar"
        perigo
        aoConfirmar={aoApagar}
        aoCancelar={() => setConfirmarApagar(false)}
      />
    </form>
  )
}
