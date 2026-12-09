import { ArrowUpRight, Briefcase, Camera, GitBranch, Globe, LoaderCircle, LogOut, Mail, MessageCircle, Plus, User, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router'
import { AvisoAoSair } from '../componentes/AvisoAoSair'
import { useAvisar } from '../componentes/Avisos'
import { BarraSalvar, type EstadoSalvar } from '../componentes/BarraSalvar'
import { Confirmar } from '../componentes/Confirmar'
import { Copiar } from '../componentes/Copiar'
import { Marca } from '../componentes/Marca'
import { Numero } from '../componentes/Numero'
import { useDados } from '../dados/Dados'
import { emailValido, formatarTelefone, lerTelefone, linkHttpsValido } from '../lib/contato'
import { moeda, novoId } from '../lib/formatos'
import { comoEndereco, prepararImagem, tamanhoLegivel, type ImagemPronta } from '../lib/imagem'
import { entrada } from '../lib/movimento'
import { enderecoDaFoto, usePerfil, type Perfil, type Tecnologia, type Vitrine } from '../perfil/Perfil'

const SITE = 'https://www.matheuscode.dev.br/'
const MAXIMO_TEXTO = 2000
const MAXIMO_TECNOLOGIA = 40

/** O que a tela edita: igual ao perfil, só com o telefone do jeito que se digita. */
type Texto = Perfil

interface ItemTecnologia {
  id?: string
  chave: string
  name: string
}

const dePerfil = (perfil: Perfil): Texto => ({ ...perfil, whatsapp: formatarTelefone(perfil.whatsapp) })
const deTecnologias = (lista: Tecnologia[]): ItemTecnologia[] =>
  lista.map((t) => ({ id: t.id, chave: t.id, name: t.name }))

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

export function Conta() {
  const { perfil, tecnologias, vitrine, falhou, recarregar } = usePerfil()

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
  return <Edicao perfil={perfil} tecnologias={tecnologias} vitrine={vitrine} />
}

function Campo({ erro, children }: { erro?: string; children: ReactNode }) {
  return (
    <div className="campo-bloco">
      {children}
      {erro && (
        <p className="erro-campo" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}

function Edicao({ perfil, tecnologias, vitrine }: { perfil: Perfil; tecnologias: Tecnologia[]; vitrine: Vitrine[] }) {
  const { sair } = useOutletContext<{ sair: () => void }>()
  const { trabalhos, clientes, cobrancas } = useDados()
  const { salvar } = usePerfil()
  const avisar = useAvisar()

  const [texto, setTexto] = useState(() => dePerfil(perfil))
  const [itens, setItens] = useState(() => deTecnologias(tecnologias))
  const [foto, setFoto] = useState<{ pronta: ImagemPronta; previa: string } | null>(null)
  const [novaTecnologia, setNovaTecnologia] = useState('')
  const [erros, setErros] = useState<Partial<Record<keyof Perfil, string>>>({})
  const [estado, setEstado] = useState<EstadoSalvar>('parado')
  const [preparando, setPreparando] = useState(false)
  const [confirmarSair, setConfirmarSair] = useState(false)
  const escolhaDeFoto = useRef<HTMLInputElement>(null)

  const mudar = (campo: keyof Perfil, valor: string) => setTexto((atual) => ({ ...atual, [campo]: valor }))

  function recomecar() {
    setTexto(dePerfil(perfil))
    setItens(deTecnologias(tecnologias))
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
  }, [perfil, tecnologias])

  const novo = paraPerfil(texto)
  const mudouCampos = (Object.keys(perfil) as (keyof Perfil)[]).some((campo) => novo[campo] !== perfil[campo])
  const mudouTecnologias =
    itens.length !== tecnologias.length || itens.some((item, i) => item.id !== tecnologias[i]?.id)
  const sujo = mudouCampos || mudouTecnologias || foto !== null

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

  function adicionarTecnologia(evento: FormEvent) {
    evento.preventDefault()
    const nome = novaTecnologia.trim()
    if (!nome) return
    if (nome.length > MAXIMO_TECNOLOGIA) return avisar(`No máximo ${MAXIMO_TECNOLOGIA} letras.`, undefined, true)
    if (itens.some((item) => item.name.toLowerCase() === nome.toLowerCase())) {
      return avisar('Essa tecnologia já está na lista.', undefined, true)
    }
    setItens([...itens, { chave: novoId(), name: nome }])
    setNovaTecnologia('')
  }

  async function aoSalvar() {
    const achados = validar(novo)
    setErros(achados)
    if (Object.keys(achados).length > 0) return avisar('Confira os campos marcados', undefined, true)

    setEstado('salvando')
    try {
      const { trocouNome } = await salvar({
        perfil: novo,
        fotoNova: foto?.pronta ?? null,
        tecnologias: itens.map(({ id, name }) => ({ id, name })),
      })
      setEstado('salvo')
      avisar(trocouNome ? 'Salvo. O nome também mudou no Sobre e no rodapé.' : 'Salvo. O site já mostra as mudanças.')
      setTimeout(() => setEstado('parado'), 1400)
    } catch (erro) {
      setEstado('parado')
      avisar((erro as Error).message || 'Não foi possível salvar', undefined, true)
    }
  }

  const somar = (pagas: boolean) =>
    cobrancas.filter((c) => Boolean(c.pago_em) === pagas).reduce((soma, c) => soma + c.valor, 0)

  const numeros = [
    { nome: 'Projetos', texto: String(trabalhos.length), para: '/projetos' },
    { nome: 'Clientes', texto: String(clientes.length) },
    { nome: 'Recebido', texto: moeda(somar(true)) },
    { nome: 'A receber', texto: moeda(somar(false)), para: '/projetos?receber=1' },
  ]

  const telefone = lerTelefone(texto.whatsapp)
  const contatos = [
    {
      campo: 'whatsapp',
      nome: 'WhatsApp',
      Icone: MessageCircle,
      tipo: 'tel',
      link: telefone ? `https://wa.me/${telefone}` : '',
    },
    {
      campo: 'email',
      nome: 'E-mail',
      Icone: Mail,
      tipo: 'email',
      link: emailValido(novo.email) ? `mailto:${novo.email}` : '',
    },
    { campo: 'github', nome: 'GitHub', Icone: GitBranch, tipo: 'url', link: linkHttpsValido(novo.github) ? novo.github : '' },
    {
      campo: 'linkedin',
      nome: 'LinkedIn',
      Icone: Briefcase,
      tipo: 'url',
      link: linkHttpsValido(novo.linkedin) ? novo.linkedin : '',
    },
  ] as const

  // Cada bloco entra um pouco depois do anterior.
  const entrar = (ordem: number) => ({
    variants: entrada,
    custom: ordem * 2,
    initial: 'fora',
    animate: 'dentro',
  })

  const aparecerBarra = sujo || estado !== 'parado'
  const imagem = foto?.previa ?? enderecoDaFoto(texto.foto)

  return (
    <div className={aparecerBarra ? 'com-barra-salvar' : undefined}>
      <header className="topo">
        <h1>Conta</h1>
      </header>

      <motion.section className="perfil perfil-edicao" {...entrar(0)}>
        <button
          type="button"
          className="perfil-foto"
          aria-label="Trocar foto"
          disabled={preparando}
          onClick={() => escolhaDeFoto.current?.click()}
        >
          {imagem ? <img src={imagem} alt={`Foto de ${novo.nome}`} /> : <User size={36} />}
          <span className="perfil-foto-camera">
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

        <div className="perfil-campos">
          <Campo erro={erros.nome}>
            <input
              className="campo campo-nome"
              placeholder="Nome"
              aria-label="Nome"
              aria-invalid={Boolean(erros.nome)}
              maxLength={60}
              value={texto.nome}
              onChange={(e) => mudar('nome', e.target.value)}
            />
          </Campo>
          <Campo erro={erros.atuacao}>
            <input
              className="campo"
              placeholder="Atuação"
              aria-label="Atuação"
              aria-invalid={Boolean(erros.atuacao)}
              maxLength={80}
              value={texto.atuacao}
              onChange={(e) => mudar('atuacao', e.target.value)}
            />
          </Campo>
          <Campo erro={erros.formacao}>
            <input
              className="campo"
              placeholder="Formação"
              aria-label="Formação"
              aria-invalid={Boolean(erros.formacao)}
              maxLength={80}
              value={texto.formacao}
              onChange={(e) => mudar('formacao', e.target.value)}
            />
          </Campo>
        </div>
      </motion.section>

      <motion.div className="numeros" {...entrar(1)}>
        {numeros.map(({ nome, texto: valor, para }) => {
          const miolo = (
            <>
              <span>{nome}</span>
              <strong style={{ '--letras': valor.length } as CSSProperties}>
                <Numero texto={valor} />
              </strong>
            </>
          )
          return para ? (
            <Link key={nome} to={para}>
              {miolo}
            </Link>
          ) : (
            <div key={nome}>{miolo}</div>
          )
        })}
      </motion.div>

      <div className="conta-grade">
        <motion.section className="bloco" {...entrar(2)}>
          <header className="bloco-topo">
            <h2>Contato</h2>
          </header>
          <ul className="linhas">
            {contatos.map(({ campo, nome, Icone, tipo, link }) => (
              <li key={campo} className="linha contato campo-linha">
                <Icone size={18} />
                <Campo erro={erros[campo]}>
                  <input
                    className="campo"
                    type={tipo}
                    placeholder={nome}
                    aria-label={nome}
                    aria-invalid={Boolean(erros[campo])}
                    value={texto[campo]}
                    onChange={(e) => mudar(campo, e.target.value)}
                  />
                </Campo>
                <Copiar texto={texto[campo].trim()} nome={nome} />
                {link ? (
                  <a className="redondo" href={link} target="_blank" rel="noreferrer" aria-label={`Abrir ${nome}`}>
                    <ArrowUpRight size={17} />
                  </a>
                ) : (
                  <span className="redondo desligado" aria-hidden="true">
                    <ArrowUpRight size={17} />
                  </span>
                )}
              </li>
            ))}
            <li className="linha contato campo-linha">
              <Globe size={18} />
              <Campo>
                <input className="campo" aria-label="Site" value="matheuscode.dev.br" readOnly />
              </Campo>
              <Copiar texto={SITE} nome="Site" />
              <a className="redondo" href={SITE} target="_blank" rel="noreferrer" aria-label="Abrir Site">
                <ArrowUpRight size={17} />
              </a>
            </li>
          </ul>
        </motion.section>

        <motion.div className="conta-coluna" {...entrar(3)}>
          <section className="bloco">
            <header className="bloco-topo">
              <h2>Sobre</h2>
            </header>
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
          </section>

          <section className="bloco">
            <header className="bloco-topo">
              <h2>Tecnologias</h2>
            </header>
            {itens.length > 0 && (
              <ul className="chips">
                {itens.map((item) => (
                  <li key={item.chave} className="chip">
                    {item.name}
                    <button
                      type="button"
                      aria-label={`Remover ${item.name}`}
                      onClick={() => setItens(itens.filter((outro) => outro.chave !== item.chave))}
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form className="chips-novo" onSubmit={adicionarTecnologia}>
              <input
                className="campo"
                placeholder="Nova tecnologia"
                aria-label="Nova tecnologia"
                maxLength={MAXIMO_TECNOLOGIA}
                value={novaTecnologia}
                onChange={(e) => setNovaTecnologia(e.target.value)}
              />
              <button type="submit" className="redondo" aria-label="Adicionar tecnologia" disabled={!novaTecnologia.trim()}>
                <Plus size={18} />
              </button>
            </form>
          </section>

          {vitrine.some((p) => p.visible) && (
            <section className="bloco">
              <header className="bloco-topo">
                <h2>No site</h2>
              </header>
              <div className="atalhos">
                {vitrine
                  .filter((p) => p.visible)
                  .map(({ id, title, url }) => (
                    <a key={id} href={url} target="_blank" rel="noreferrer">
                      {title} <ArrowUpRight size={16} />
                    </a>
                  ))}
              </div>
            </section>
          )}

          <button
            type="button"
            className="botao botao-contorno"
            onClick={() => (sujo ? setConfirmarSair(true) : sair())}
          >
            <LogOut size={18} /> Sair
          </button>
        </motion.div>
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
