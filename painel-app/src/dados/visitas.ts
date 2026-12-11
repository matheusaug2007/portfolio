import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Registro } from '../lib/visitas'

// O maior período da tela é 90 dias, e a comparação precisa dos 90 anteriores.
const DIAS_GUARDADOS = 180
const POR_VEZ = 1000

// Fica na memória: voltar para a tela mostra na hora, enquanto busca de novo.
let guardado: Registro[] | null = null

async function buscar(): Promise<Registro[]> {
  const desde = new Date(Date.now() - DIAS_GUARDADOS * 86_400_000).toISOString()
  const todos: Registro[] = []
  // O Supabase entrega no máximo 1000 linhas por vez.
  for (let de = 0; ; de += POR_VEZ) {
    const { data, error } = await supabase
      .from('visitas')
      .select('quando, visitante, acao, detalhe, origem, aparelho')
      .gte('quando', desde)
      .order('id')
      .range(de, de + POR_VEZ - 1)
    if (error) throw error
    todos.push(...(data as Registro[]))
    if (data.length < POR_VEZ) return todos
  }
}

export function useVisitas() {
  const [registros, setRegistros] = useState(guardado)
  const [falhou, setFalhou] = useState(false)

  const carregar = useCallback(async () => {
    setFalhou(false)
    try {
      guardado = await buscar()
      setRegistros(guardado)
    } catch {
      setFalhou(true)
    }
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  return { registros, falhou, carregar }
}
