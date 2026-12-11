import { RefreshCw } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { supabase } from '../lib/supabase'
import { diaDoPedido } from '../lib/formatos'

interface Nota {
  trabalho_id: string
  medido_em: string
  velocidade: number
  busca: number
  acessibilidade: number
  boas_praticas: number
  melhorias: string[]
}

const AREAS = [
  { campo: 'velocidade', nome: 'Velocidade' },
  { campo: 'busca', nome: 'Busca' },
  { campo: 'acessibilidade', nome: 'Acessibilidade' },
  { campo: 'boas_praticas', nome: 'Boas práticas' },
] as const

// As notas ficam aqui fora para trocar de site sem buscar tudo de novo.
let notas: Nota[] | null = null
let buscando = false
const ouvintes = new Set<() => void>()

async function buscar() {
  if (buscando) return
  buscando = true
  const { data, error } = await supabase.from('notas_google').select('*').order('medido_em', { ascending: false }).limit(300)
  buscando = false
  if (error) return
  notas = data as Nota[]
  ouvintes.forEach((avisar) => avisar())
}

function useNotas() {
  const atual = useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar)
      return () => ouvintes.delete(avisar)
    },
    () => notas,
  )
  useEffect(() => {
    if (!notas) void buscar()
  }, [])
  return atual
}

/** As mesmas faixas que o Google usa. */
const faixa = (nota: number) => (nota >= 90 ? 'boa' : nota >= 50 ? 'media' : 'ruim')

/** Nota do Google de um site, com o botão de medir na hora. */
export function NotaGoogle({ trabalhoId }: { trabalhoId: string }) {
  const todas = useNotas()
  const [medindo, setMedindo] = useState(false)
  const [erro, setErro] = useState('')
  // Vêm da mais nova para a mais antiga.
  const [ultima, anterior] = todas?.filter((n) => n.trabalho_id === trabalhoId) ?? []

  async function medir() {
    setMedindo(true)
    setErro('')
    const { error } = await supabase.functions.invoke('notas-google', { body: { trabalho_id: trabalhoId } })
    if (error) {
      const resposta = await error.context?.json?.().catch(() => null)
      setErro(
        resposta?.erro === 'sem_chave'
          ? 'Falta cadastrar a chave do Google no Supabase.'
          : 'O Google não conseguiu medir agora. Tente de novo daqui a pouco.',
      )
    } else {
      await buscar()
    }
    setMedindo(false)
  }

  return (
    <section className="nota-google">
      <header>
        <h4>Nota do Google</h4>
        <button type="button" onClick={medir} disabled={medindo}>
          <RefreshCw size={13} className={medindo ? 'girando' : undefined} />
          {medindo ? 'Medindo… leva um minuto' : 'Medir agora'}
        </button>
      </header>

      {erro && <p className="nota-erro" role="alert">{erro}</p>}

      {!ultima ? (
        <p className="nota-vazia">Ainda não medido.</p>
      ) : (
        <>
          <ul>
            {AREAS.map(({ campo, nome }) => {
              const valor = ultima[campo]
              const mudou = anterior ? valor - anterior[campo] : 0
              return (
                <li key={campo} className={faixa(valor)}>
                  <span className="nota-anel" style={{ background: `conic-gradient(currentColor ${valor}%, var(--linha) 0)` }}>
                    <strong>{valor}</strong>
                  </span>
                  <span className="nota-nome">{nome}</span>
                  {mudou !== 0 && <small>{mudou > 0 ? `+${mudou}` : mudou}</small>}
                </li>
              )
            })}
          </ul>
          {ultima.melhorias.length > 0 && (
            <details>
              <summary>O que o Google sugere melhorar</summary>
              <ol>
                {ultima.melhorias.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ol>
            </details>
          )}
          <p className="nota-quando">Medido no celular em {diaDoPedido(ultima.medido_em)}. De 90 para cima é ótimo.</p>
        </>
      )}
    </section>
  )
}
