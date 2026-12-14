import { ArrowRight, Camera, ChevronDown, LoaderCircle, LogOut, User } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router'
import { AvisoAoSair } from '../componentes/AvisoAoSair'
import { useAvisar } from '../componentes/Avisos'
import { BarraSalvar, type EstadoSalvar } from '../componentes/BarraSalvar'
import { BotaoInstalar } from '../componentes/BotaoInstalar'
import { Campo } from '../componentes/Campo'
import { Confirmar } from '../componentes/Confirmar'
import { Expansivel } from '../componentes/Expansivel'
import { Marca } from '../componentes/Marca'
import { emailValido, formatarTelefone, lerTelefone, linkHttpsValido, mascararTelefone } from '../lib/contato'
import { useCelular } from '../lib/celular'
import { comoEndereco, prepararImagem, tamanhoLegivel, type ImagemPronta } from '../lib/imagem'
import { enderecoDaFoto, usePerfil, type Perfil } from '../perfil/Perfil'

const MAXIMO_TEXTO = 2000

/** O que a tela edita: igual ao perfil, só com o telefone do jeito que se digita. */
type Texto = Perfil

const dePerfil = (perfil: Perfil): Texto => ({ ...perfil, whatsapp: formatarTelefone(perfil.whatsapp) })

/** Do que está na tela para o que vai ao banco. */
const paraPerfil = (texto: Texto): Perfil => ({
  nome: texto.nome.trim(),
  atuacao: texto.atuacao.trim(),
  formacao: texto.formacao.trim(),
  sobre1: texto.sobre1.trim(),
  sobre2: texto.sobre2.trim(),
  whatsapp: lerTelefone(texto.whatsapp) ?? texto.whatsapp.trim(),
  email: texto.email.trim(),
  github: texto.github.trim(),
  linkedin: texto.linkedin.trim(),
  foto: texto.foto,
})

function validar(perfil: Perfil): Partial<Record<keyof Perfil, string>> {
  const erros: Partial<Record<keyof Perfil, string>> = {}
  if (!perfil.nome) erros.nome = 'Escreva o nome'
  if (!perfil.atuacao) erros.atuacao = 'Escreva a atuação'
  if (!perfil.formacao) erros.formacao = 'Escreva a formação'
  if (!perfil.sobre1) erros.sobre1 = 'Escreva o primeiro parágrafo'
  if (!lerTelefone(perfil.whatsapp)) erros.whatsapp = 'Use o DDD e o número'
  if (!emailValido(perfil.email)) erros.email = 'E-mail inválido'
  if (!linkHttpsValido(perfil.github)) erros.github = 'O link precisa começar com https://'
  if (!linkHttpsValido(perfil.linkedin)) erros.linkedin = 'O link precisa começar com https://'
  return erros
}

type Parte = 'dados' | 'contato' | 'sobre'

const PARTE_DO_CAMPO: Partial<Record<keyof Perfil, Parte>> = {
  nome: 'dados',
  atuacao: 'dados',
  formacao: 'dados',
  whatsapp: 'contato',
  email: 'contato',
  github: 'contato',
  linkedin: 'contato',
  sobre1: 'sobre',
}

const CONTATOS = [
  { campo: 'whatsapp', nome: 'WhatsApp', tipo: 'tel' },
  { campo: 'email', nome: 'E-mail', tipo: 'email' },
  { campo: 'github', nome: 'GitHub', tipo: 'url' },
  { campo: 'linkedin', nome: 'LinkedIn', tipo: 'url' },
] as const

export function Conta() {
  const { perfil, falhou, recarregar } = usePerfil()

  if (!perfil) {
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
  return <Edicao perfil={perfil} />
}

function Edicao({ perfil }: { perfil: Perfil }) {
  const { sair } = useOutletContext<{ sair: () => void }>()
  const { salvar, tecnologias } = usePerfil()
  const avisar = useAvisar()
  const celular = useCelular()

  const [texto, setTexto] = useState(() => dePerfil(perfil))
  const [foto, setFoto] = useState<{ pronta: ImagemPronta; previa: string } | null>(null)
  const [erros, setErros] = useState<Partial<Record<keyof Perfil, string>>>({})
  const [estado, setEstado] = useState<EstadoSalvar>('parado')
  const [preparando, setPreparando] = useState(false)
  const [confirmarSair, setConfirmarSair] = useState(false)
  // Tudo começa fechado, e só uma parte fica aberta por vez.
  const [aberta, setAberta] = useState<Parte | null>(null)
  const escolhaDeFoto = useRef<HTMLInputElement>(null)

  const mudar = (campo: keyof Perfil, valor: string) => {
    setTexto((atual) => ({ ...atual, [campo]: valor }))
    // Mexeu no campo: o aviso de erro dele já não vale.
    setErros((atuais) => (atuais[campo] ? { ...atuais, [campo]: undefined } : atuais))
  }

  function recomecar() {
    setTexto(dePerfil(perfil))
    setFoto(null)
    setErros({})
  }

  // Depois de salvar o perfil é recarregado: a tela passa a mostrar o que ficou no banco.
  const primeira = useRef(true)
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    recomecar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil])

  const novo = paraPerfil(texto)
  const sujo = foto !== null || (Object.keys(perfil) as (keyof Perfil)[]).some((campo) => novo[campo] !== perfil[campo])

  async function escolherFoto(arquivo: File | undefined) {
    if (!arquivo) return
    setPreparando(true)
    try {
      const pronta = await prepararImagem(arquivo)
      setFoto({ pronta, previa: await comoEndereco(pronta.blob) })
      if (pronta.reduzida) avisar(`Foto reduzida para ${tamanhoLegivel(pronta.blob.size)}`)
    } catch (erro) {
      avisar((erro as Error).message, undefined, true)
    } finally {
      setPreparando(false)
    }
  }

  function removerFoto() {
    setFoto(null)
    mudar('foto', '')
  }

  async function aoSalvar() {
    const achados = validar(novo)
    setErros(achados)
    const comErro = (Object.keys(achados) as (keyof Perfil)[])[0]
    if (comErro) {
      // Abre a parte do primeiro erro, para ele não ficar escondido.
      setAberta(PARTE_DO_CAMPO[comErro] ?? null)
      // No celular está tudo aberto: a tela rola até o campo.
      if (celular) {
        requestAnimationFrame(() =>
          document.querySelector('.conta [aria-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
        )
      }
      return avisar('Confira os campos marcados', undefined, true)
    }

    setEstado('salvando')
    try {
      const { trocouNome } = await salvar({
        perfil: novo,
        fotoNova: foto?.pronta ?? null,
        // As tecnologias são editadas na aba delas: aqui vão como estão.
        tecnologias: tecnologias.map(({ id, name }) => ({ id, name })),
      })
      setEstado('salvo')
      avisar(trocouNome ? 'Salvo. O nome também mudou no Sobre e no rodapé.' : 'Salvo. O site já mostra as mudanças.')
      setTimeout(() => setEstado('parado'), 1400)
    } catch (erro) {
      setEstado('parado')
      avisar((erro as Error).message || 'Não foi possível salvar', undefined, true)
    }
  }

  const aparecerBarra = sujo || estado !== 'parado'
  const imagem = foto?.previa ?? enderecoDaFoto(texto.foto)
  // No celular as três partes ficam sempre abertas.
  const parte = (nome: Parte) => ({
    fixa: celular,
    aberta: aberta === nome,
    aoTocar: () => setAberta(aberta === nome ? null : nome),
  })

  return (
    <div className={aparecerBarra ? 'conta com-barra-salvar' : 'conta'}>
      <div className="conta-eu">
        <button
          type="button"
          className="conta-foto"
          aria-label={imagem ? 'Trocar foto' : 'Adicionar foto'}
          disabled={preparando}
          onClick={() => escolhaDeFoto.current?.click()}
        >
          {imagem ? <img src={imagem} alt={`Foto de ${novo.nome}`} /> : <User size={44} />}
          <span className="conta-foto-camera">
            {preparando ? <LoaderCircle size={16} className="girar" /> : <Camera size={16} />}
          </span>
        </button>
        <input
          ref={escolhaDeFoto}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          aria-label="Escolher foto"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            escolherFoto(arquivo)
          }}
        />

        <h1>{novo.nome || 'Conta'}</h1>
        {novo.atuacao && <p>{novo.atuacao}</p>}

        <div className="conta-foto-acoes">
          <button type="button" className="texto-botao" disabled={preparando} onClick={() => escolhaDeFoto.current?.click()}>
            {imagem ? 'Trocar foto' : 'Adicionar foto'}
          </button>
          {imagem && (
            <button type="button" className="texto-botao" onClick={removerFoto}>
              Remover foto
            </button>
          )}
        </div>
      </div>

      <div className="conta-partes">
        <Secao titulo="Dados" {...parte('dados')}>
          {(
            [
              { campo: 'nome', nome: 'Nome', maximo: 60 },
              { campo: 'atuacao', nome: 'Atuação', maximo: 80 },
              { campo: 'formacao', nome: 'Formação', maximo: 80 },
            ] as const
          ).map(({ campo, nome, maximo }) => (
            <label key={campo} className="conta-campo">
              {nome}
              <Campo erro={erros[campo]}>
                <input
                  className="campo"
                  aria-label={nome}
                  aria-invalid={Boolean(erros[campo])}
                  maxLength={maximo}
                  value={texto[campo]}
                  onChange={(e) => mudar(campo, e.target.value)}
                />
              </Campo>
            </label>
          ))}
        </Secao>

        <Secao titulo="Contato" {...parte('contato')}>
          {CONTATOS.map(({ campo, nome, tipo }) => (
            <label key={campo} className="conta-campo">
              {nome}
              <Campo erro={erros[campo]}>
                <input
                  className="campo"
                  type={tipo}
                  aria-label={nome}
                  aria-invalid={Boolean(erros[campo])}
                  value={texto[campo]}
                  onChange={(e) => mudar(campo, campo === 'whatsapp' ? mascararTelefone(e.target.value) : e.target.value)}
                />
              </Campo>
            </label>
          ))}
        </Secao>

        <Secao titulo="Sobre" {...parte('sobre')}>
          <Campo erro={erros.sobre1}>
            <textarea
              className="campo"
              rows={5}
              placeholder="Primeiro parágrafo"
              aria-label="Sobre, primeiro parágrafo"
              aria-invalid={Boolean(erros.sobre1)}
              maxLength={MAXIMO_TEXTO}
              value={texto.sobre1}
              onChange={(e) => mudar('sobre1', e.target.value)}
            />
          </Campo>
          <Campo>
            <textarea
              className="campo"
              rows={4}
              placeholder="Segundo parágrafo"
              aria-label="Sobre, segundo parágrafo"
              maxLength={MAXIMO_TEXTO}
              value={texto.sobre2}
              onChange={(e) => mudar('sobre2', e.target.value)}
            />
          </Campo>
        </Secao>

        {/* No celular o Portfólio está na barra de baixo. */}
        {!celular && (
          <Link to="/portfolio" className="conta-linha">
            Portfólio
            <ArrowRight size={18} />
          </Link>
        )}
      </div>

      <div className="conta-fim">
        <BotaoInstalar />
        <button type="button" className="botao botao-contorno" onClick={() => (sujo ? setConfirmarSair(true) : sair())}>
          <LogOut size={18} /> Sair
        </button>
      </div>

      <BarraSalvar visivel={aparecerBarra} estado={estado} aoSalvar={aoSalvar} aoDescartar={recomecar} />
      <AvisoAoSair sujo={sujo} />
      <Confirmar
        aberto={confirmarSair}
        titulo="Sair sem salvar?"
        confirmar="Sair sem salvar"
        cancelar="Continuar editando"
        perigo
        aoConfirmar={() => sair()}
        aoCancelar={() => setConfirmarSair(false)}
      />
    </div>
  )
}

function Secao({
  titulo,
  fixa,
  aberta,
  aoTocar,
  children,
}: {
  titulo: string
  /** Sem abrir e fechar: o conteúdo aparece sempre. */
  fixa: boolean
  aberta: boolean
  aoTocar: () => void
  children: ReactNode
}) {
  if (fixa) {
    return (
      <section>
        <h2 className="conta-titulo">{titulo}</h2>
        <div className="conta-miolo">{children}</div>
      </section>
    )
  }
  return (
    <section>
      <h2>
        <button type="button" className="conta-linha" aria-expanded={aberta} onClick={aoTocar}>
          {titulo}
          <ChevronDown size={18} />
        </button>
      </h2>
      <Expansivel aberto={aberta}>
        <div className="conta-miolo">{children}</div>
      </Expansivel>
    </section>
  )
}
