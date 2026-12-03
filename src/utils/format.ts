import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/** Datas vindas de <input type="date"> devem ser interpretadas no fuso local. */
function paraData(valor: string): Date | null {
  if (!valor) return null
  try {
    const data = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? parseISO(valor) : new Date(valor)
    return Number.isNaN(data.getTime()) ? null : data
  } catch {
    return null
  }
}

export function fmtData(iso: string): string {
  const data = paraData(iso)
  return data ? format(data, 'dd/MM/yyyy', { locale: ptBR }) : iso || '-'
}

export function fmtDataHora(iso: string): string {
  const data = paraData(iso)
  return data ? format(data, 'dd/MM/yyyy HH:mm', { locale: ptBR }) : iso || '-'
}

/** Data de hoje no fuso local, no formato aceito por <input type="date">. */
export function hojeISO(): string {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

/** Converte qualquer ISO para o valor de <input type="date"> no fuso local. */
export function paraInputDate(iso: string): string {
  const data = paraData(iso)
  if (!data) return ''
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}
