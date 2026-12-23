import { ChevronDown, Plus, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type CSSProperties } from 'react'
import { useAvisar } from '../componentes/Avisos'
import { Expansivel } from '../componentes/Expansivel'
import { FormularioAcerto } from '../componentes/FormularioAcerto'
import { FormularioConta } from '../componentes/FormularioConta'
import { LinhaAcerto } from '../componentes/LinhaAcerto'
import { LinhaConta } from '../componentes/LinhaConta'
import { Numero } from '../componentes/Numero'
import { useDados } from '../dados/Dados'
import type { Conta } from '../dados/tipos'
import { historico, listaAPagar, resumo } from '../lib/contas'
import { hoje, moeda, nomeDoMes, somarDias } from '../lib/formatos'
import { entrada } from '../lib/movimento'

/** Minhas contas: o financeiro pessoal. Contas a pagar, acertos com pessoas e o que já foi pago. */
export function TelaContas() {
  const { contas, acertos, contasFalhou, recarregar, criarConta, criarAcerto } = useDados()
  const avisar = useAvisar()
  const [novaConta, setNovaConta] = useState(false)
  const [novoAcerto, setNovoAcerto] = useState(false)
  const [verAcertados, setVerAcertados] = useState(false)
  // Pagas nesta visita: ficam riscadas no lugar até sair da aba.
  const [pagasAgora, setPagasAgora] = useState<string[]>([])

  const { aPagar, atrasadas, euDevo, meDevem } = resumo(contas, acertos, hoje())
  const abertas = listaAPagar(contas, pagasAgora)
  // Com data primeiro, da mais perto para a mais longe; sem data no fim.
  const emAberto = acertos
    .filter((a) => !a.acertado_em)
    .sort((a, b) => (a.data ?? '9').localeCompare(b.data ?? '9'))
  const acertados = acertos
    .filter((a) => a.acertado_em)
    .sort((a, b) => b.acertado_em!.localeCompare(a.acertado_em!))
  const meses = historico(contas)

  const numero = (rotulo: string, valor: number, detalhe?: string) => {
    const texto = moeda(valor)
    return (
      <div>
        <span>{rotulo}</span>
        <strong style={{ '--letras': texto.length } as CSSProperties}>
          <Numero texto={texto} />
        </strong>
        {detalhe && <small className="prazo atrasado">{detalhe}</small>}
      </div>
    )
  }

  return (
    <>
      <header className="topo">
        <h1>Minhas contas</h1>
      </header>

      {contasFalhou && (
        <div className="minhas-erro" role="alert">
          <span>Não deu para carregar as contas e os acertos. O que aparece aqui pode estar desatualizado.</span>
          <button type="button" className="texto-botao" onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {!(contasFalhou && contas.length === 0 && acertos.length === 0) && (
        <div className="numeros minhas-numeros">
          {numero('A pagar este mês', aPagar, atrasadas === 0 ? undefined : atrasadas === 1 ? '1 atrasada' : `${atrasadas} atrasadas`)}
          {euDevo > 0 && numero('Eu devo', euDevo)}
          {meDevem > 0 && numero('Me devem', meDevem)}
        </div>
      )}

      <div className="minhas">
        <section className="bloco">
          <header className="bloco-topo">
            <h2>A pagar</h2>
            <button
              type="button"
              className="redondo mais-menos"
              aria-label={novaConta ? 'Fechar' : 'Nova conta'}
              aria-expanded={novaConta}
              onClick={() => setNovaConta(!novaConta)}
            >
              {novaConta ? <X size={18} /> : <Plus size={18} />}
            </button>
          </header>

          <Expansivel aberto={novaConta}>
            <FormularioConta
              inicial={{ nome: '', valor: 0, vencimento: somarDias(7), repete_todo_mes: false, anotacao: '' }}
              aoSalvar={(campos) => {
                criarConta(campos)
                setNovaConta(false)
                avisar('Conta salva')
              }}
            />
          </Expansivel>

          {abertas.length === 0 && !novaConta && !contasFalhou && (
            <p className="vazio-linha">{contas.length === 0 ? 'Nenhuma conta anotada' : 'Tudo pago'}</p>
          )}

          <ul className="lembretes">
            {abertas.map((conta, i) => (
              <motion.li key={conta.id} variants={entrada} custom={i} initial="fora" animate="dentro">
                <LinhaConta conta={conta} aoPagar={(id) => setPagasAgora((lista) => [...lista, id])} />
              </motion.li>
            ))}
          </ul>
        </section>

        <section className="bloco">
          <header className="bloco-topo">
            <h2>Acertos</h2>
            <button
              type="button"
              className="redondo mais-menos"
              aria-label={novoAcerto ? 'Fechar' : 'Novo acerto'}
              aria-expanded={novoAcerto}
              onClick={() => setNovoAcerto(!novoAcerto)}
            >
              {novoAcerto ? <X size={18} /> : <Plus size={18} />}
            </button>
          </header>

          <Expansivel aberto={novoAcerto}>
            <FormularioAcerto
              inicial={{ pessoa: '', valor: 0, eu_devo: true, data: null, anotacao: '' }}
              aoSalvar={(campos) => {
                criarAcerto(campos)
                setNovoAcerto(false)
                avisar('Acerto salvo')
              }}
            />
          </Expansivel>

          {emAberto.length === 0 && !novoAcerto && !contasFalhou && <p className="vazio-linha">Nenhum acerto em aberto</p>}

          <ul className="lembretes">
            {emAberto.map((acerto, i) => (
              <motion.li key={acerto.id} variants={entrada} custom={i} initial="fora" animate="dentro">
                <LinhaAcerto acerto={acerto} />
              </motion.li>
            ))}
          </ul>

          {acertados.length > 0 && (
            <>
              <button
                type="button"
                className="minhas-abrir"
                aria-expanded={verAcertados}
                onClick={() => setVerAcertados(!verAcertados)}
              >
                Acertados ({acertados.length})
                <ChevronDown size={16} />
              </button>
              <Expansivel aberto={verAcertados}>
                <ul className="lembretes">
                  {acertados.map((acerto) => (
                    <li key={acerto.id}>
                      <LinhaAcerto acerto={acerto} />
                    </li>
                  ))}
                </ul>
              </Expansivel>
            </>
          )}
        </section>

        <section className="bloco">
          <header className="bloco-topo">
            <h2>Histórico</h2>
          </header>
          {meses.length === 0 && !contasFalhou && <p className="vazio-linha">As contas pagas aparecem aqui, mês a mês</p>}
          <ul className="minhas-meses">
            {meses.map((mes) => (
              <li key={mes.mes}>
                <Mes {...mes} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function Mes({ mes, total, contas }: { mes: string; total: number; contas: Conta[] }) {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <button type="button" className="minhas-mes" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <ChevronDown size={16} />
        <span>{nomeDoMes(mes)}</span>
        <strong>{moeda(total)} pagos</strong>
      </button>
      <Expansivel aberto={aberto}>
        {/* As mesmas linhas da lista: tocar no círculo reabre uma conta paga por engano. */}
        <ul className="lembretes minhas-pagas">
          {contas.map((conta) => (
            <li key={conta.id}>
              <LinhaConta conta={conta} />
            </li>
          ))}
        </ul>
      </Expansivel>
    </>
  )
}
