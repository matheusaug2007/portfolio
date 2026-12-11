import { Highlighter } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AbasPortfolio } from '../componentes/AbasPortfolio'
import { AvisoAoSair } from '../componentes/AvisoAoSair'
import { useAvisar } from '../componentes/Avisos'
import { BarraSalvar, type EstadoSalvar } from '../componentes/BarraSalvar'
import { Escolhas } from '../componentes/Escolhas'
import { Marca } from '../componentes/Marca'
import { PreviaSite } from '../componentes/PreviaSite'
import { supabase } from '../lib/supabase'
import { alternarDestaque, MAXIMO_TEXTO, PARTES, type CampoDeTexto } from '../textos/campos'

interface Linha {
  key: string
  label: string
  value: string
  sort: number
}

const CAMPOS = PARTES.flatMap((parte) => parte.campos)

export function TelaTextos() {
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const [falhou, setFalhou] = useState(false)

  const carregar = useCallback(async () => {
    setFalhou(false)
    const { data, error } = await supabase.from('site_content').select('key,label,value,sort')
    if (error) {
      console.error(error)
      return setFalhou(true)
    }
    setLinhas(data as Linha[])
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  return (
    <>
      <header className="topo">
        <h1>Portfólio</h1>
      </header>
      <AbasPortfolio />

      {linhas ? (
        <Editor linhas={linhas} aoSalvar={setLinhas} />
      ) : falhou ? (
        <div className="vazio" role="alert">
          <h2>Não foi possível carregar</h2>
          <button type="button" className="botao" onClick={carregar}>
            Tentar de novo
          </button>
        </div>
      ) : (
        <div className="espera" role="status" aria-label="Carregando">
          <Marca />
        </div>
      )}
    </>
  )
}

function Editor({ linhas, aoSalvar }: { linhas: Linha[]; aoSalvar: (linhas: Linha[]) => void }) {
  const avisar = useAvisar()

  // O que está no banco (ou, para campo sem linha, o que o site já mostra).
  const salvos = useMemo(() => {
    const doBanco = Object.fromEntries(linhas.map((l) => [l.key, l.value]))
    for (const campo of CAMPOS) doBanco[campo.chave] ??= campo.padrao ?? ''
    return doBanco
  }, [linhas])

  // Só o que foi mexido.
  const [mudancas, setMudancas] = useState<Record<string, string>>({})
  const [parte, setParte] = useState(PARTES[0].valor)
  const [modo, setModo] = useState('editar')
  const [foco, setFoco] = useState('')
  const [estado, setEstado] = useState<EstadoSalvar>('parado')

  const textos = useMemo(() => ({ ...salvos, ...mudancas }), [salvos, mudancas])
  const mudados = Object.keys(mudancas).filter((chave) => mudancas[chave] !== salvos[chave])
  const sujo = mudados.length > 0
  const escolhida = PARTES.find((p) => p.valor === parte)!

  const mudar = (chave: string, valor: string) => setMudancas((atual) => ({ ...atual, [chave]: valor }))

  async function salvar() {
    setEstado('salvando')
    const novas: Linha[] = mudados.map((chave) => {
      const existente = linhas.find((l) => l.key === chave)
      const dona = PARTES.find((p) => p.campos.some((c) => c.chave === chave))!
      const campo = dona.campos.find((c) => c.chave === chave)!
      return {
        key: chave,
        label: existente?.label ?? `${dona.nome}: ${campo.nome}`,
        value: mudancas[chave],
        sort: existente?.sort ?? 0,
      }
    })
    // Uma só gravação: ou entra tudo, ou nada.
    const { error } = await supabase.from('site_content').upsert(novas, { onConflict: 'key' })
    if (error) {
      console.error(error)
      setEstado('parado')
      return avisar('Não foi possível salvar', undefined, true)
    }
    aoSalvar([...linhas.filter((l) => !mudados.includes(l.key)), ...novas])
    setMudancas({})
    setEstado('salvo')
    avisar('Salvo. O site já mostra as mudanças.')
    setTimeout(() => setEstado('parado'), 1400)
  }

  const barra = sujo || estado !== 'parado'

  return (
    <div className={barra ? 'com-barra-salvar' : undefined}>
      <div className="textos-modo">
        <Escolhas
          nome="Mostrar"
          unica
          opcoes={[
            { valor: 'editar', rotulo: 'Editar' },
            { valor: 'previa', rotulo: 'Prévia' },
          ]}
          marcadas={[modo]}
          aoTocar={setModo}
        />
      </div>

      <div className={`textos textos-${modo}`}>
        <div className="textos-formulario">
          <Escolhas
            nome="Parte do site"
            unica
            opcoes={PARTES.map((p) => ({ valor: p.valor, rotulo: p.nome }))}
            marcadas={[parte]}
            aoTocar={(valor) => {
              setParte(valor)
              setFoco(PARTES.find((p) => p.valor === valor)!.campos[0].chave)
            }}
          />

          {escolhida.campos.map((campo) => (
            <Texto
              key={campo.chave}
              campo={campo}
              valor={textos[campo.chave]}
              aoMudar={(valor) => mudar(campo.chave, valor)}
              aoFocar={() => setFoco(campo.chave)}
            />
          ))}

          {parte === 'sobre' && (
            <div className="atalhos">
              <Link to="/conta">Parágrafos, formação e foto ficam na Conta</Link>
            </div>
          )}
        </div>

        <PreviaSite textos={textos} foco={foco} />
      </div>

      <BarraSalvar visivel={barra} estado={estado} aoSalvar={salvar} aoDescartar={() => setMudancas({})} />
      <AvisoAoSair sujo={sujo} />
    </div>
  )
}

interface TextoProps {
  campo: CampoDeTexto
  valor: string
  aoMudar: (valor: string) => void
  aoFocar: () => void
}

function Texto({ campo, valor, aoMudar, aoFocar }: TextoProps) {
  const avisar = useAvisar()
  const caixa = useRef<HTMLTextAreaElement>(null)
  const id = `texto-${campo.chave}`

  function destacar() {
    const area = caixa.current
    if (!area) return
    const novo = alternarDestaque(valor, area.selectionStart, area.selectionEnd)
    if (novo === null) return avisar('Selecione uma palavra primeiro', undefined, true)
    aoMudar(novo)
    area.focus()
  }

  return (
    <div className="texto-campo">
      <div className="texto-topo">
        <label htmlFor={id}>{campo.nome}</label>
        {campo.destaque && (
          <button type="button" className="texto-botao" onClick={destacar}>
            <Highlighter size={15} /> Destacar
          </button>
        )}
      </div>
      {campo.longo ? (
        <textarea
          ref={caixa}
          id={id}
          className="campo"
          rows={3}
          maxLength={MAXIMO_TEXTO}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          onFocus={aoFocar}
        />
      ) : (
        <input
          id={id}
          className="campo"
          maxLength={MAXIMO_TEXTO}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          onFocus={aoFocar}
        />
      )}
    </div>
  )
}
