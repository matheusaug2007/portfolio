// Lembrete de vários dias (férias, viagem): do dia `data` até o `ultimo_dia`, inclusive.
import { diaEMes } from './formatos.ts'

/** O dia `n` dias depois de `iso` ("2027-01-01"); com `n` negativo, antes. */
export function diaDepois(iso: string, n: number) {
  const dia = new Date(`${iso}T12:00:00Z`)
  dia.setUTCDate(dia.getUTCDate() + n)
  return dia.toISOString().slice(0, 10)
}

/** Todos os dias do período, do primeiro ao último. Sem último dia, só o primeiro. */
export function diasDoPeriodo(inicio: string, fim?: string | null): string[] {
  if (!fim || fim <= inicio) return [inicio]
  const dias: string[] = []
  // Um ano e pouco no máximo: protege de uma data digitada errado.
  for (let dia = inicio; dia <= fim && dias.length < 400; dia = diaDepois(dia, 1)) dias.push(dia)
  return dias
}

/** Se o lembrete vale naquele dia. */
export const estaNoDia = (lembrete: { data: string; ultimo_dia?: string | null }, dia: string) =>
  lembrete.data <= dia && dia <= (lembrete.ultimo_dia || lembrete.data)

/** Fim antes do começo troca os dois; fim igual ao começo vira um dia só. */
export function arrumarPeriodo(data: string, ultimo: string | null | undefined) {
  if (!ultimo || ultimo === data) return { data, ultimo_dia: null }
  return ultimo < data ? { data: ultimo, ultimo_dia: data } : { data, ultimo_dia: ultimo }
}

/** "1 a 15 jan" ou, em meses diferentes, "28 dez a 3 jan". */
export function textoDoPeriodo(inicio: string, fim: string) {
  const mesmoMes = inicio.slice(0, 7) === fim.slice(0, 7)
  return `${mesmoMes ? Number(inicio.slice(8)) : diaEMes(inicio)} a ${diaEMes(fim)}`
}
