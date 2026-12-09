import { sair } from '../lib/supabase'
import { Marca } from './Marca'

/** Enquanto confere o login e busca os dados. */
export function Espera({ falhou, tentar }: { falhou?: boolean; tentar?: () => void }) {
  return (
    <main className="entrar">
      {falhou ? (
        <div className="vazio" role="alert">
          <h2>Não foi possível carregar</h2>
          <button type="button" className="botao" onClick={tentar}>
            Tentar de novo
          </button>
          <button type="button" className="texto-botao" onClick={sair}>
            Sair
          </button>
        </div>
      ) : (
        <div className="espera" role="status" aria-label="Carregando">
          <Marca />
        </div>
      )}
    </main>
  )
}
