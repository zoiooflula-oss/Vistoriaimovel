import { PESO_ESTADO, labelTipoComodo } from '../db/templates'
import type { Comodo, EstadoItem, Foto, ItemComodo } from '../types'

export interface ItemComparado {
  nome: string
  estadoEntrada: EstadoItem | null
  estadoSaida: EstadoItem | null
  descricaoEntrada: string
  descricaoSaida: string
  piorou: boolean
  fotosEntrada: Foto[]
  fotosSaida: Foto[]
}

export interface ComodoComparado {
  chave: string
  nome: string
  itens: ItemComparado[]
  piorou: boolean
}

export function itemPiorou(entrada: EstadoItem, saida: EstadoItem): boolean {
  return PESO_ESTADO[saida] > PESO_ESTADO[entrada]
}

function normalizar(texto: string): string {
  return texto.trim().toLowerCase()
}

function chaveComodo(comodo: Comodo): string {
  return `${comodo.tipo}|${normalizar(comodo.nomePersonalizado)}`
}

function nomeComodo(comodo: Comodo): string {
  return comodo.nomePersonalizado.trim() || labelTipoComodo(comodo.tipo)
}

export function compararVistorias(
  comodosEntrada: Comodo[],
  comodosSaida: Comodo[],
  itens: ItemComodo[],
  fotos: Foto[],
): ComodoComparado[] {
  const mapaEntrada = new Map(comodosEntrada.map((comodo) => [chaveComodo(comodo), comodo]))
  const mapaSaida = new Map(comodosSaida.map((comodo) => [chaveComodo(comodo), comodo]))
  const chaves = Array.from(new Set([...mapaEntrada.keys(), ...mapaSaida.keys()]))

  return chaves.map((chave) => {
    const comodoEntrada = mapaEntrada.get(chave)
    const comodoSaida = mapaSaida.get(chave)
    const itensEntrada = comodoEntrada
      ? itens.filter((item) => item.comodoId === comodoEntrada.id)
      : []
    const itensSaida = comodoSaida
      ? itens.filter((item) => item.comodoId === comodoSaida.id)
      : []

    const nomesItens = Array.from(
      new Set([
        ...itensEntrada.map((item) => normalizar(item.nome)),
        ...itensSaida.map((item) => normalizar(item.nome)),
      ]),
    )

    const itensComparados: ItemComparado[] = nomesItens.map((nome) => {
      const itemEntrada = itensEntrada.find((item) => normalizar(item.nome) === nome)
      const itemSaida = itensSaida.find((item) => normalizar(item.nome) === nome)
      const estadoEntrada = itemEntrada?.estado ?? null
      const estadoSaida = itemSaida?.estado ?? null
      const piorou =
        estadoEntrada && estadoSaida ? itemPiorou(estadoEntrada, estadoSaida) : false

      return {
        nome: itemSaida?.nome ?? itemEntrada?.nome ?? nome,
        estadoEntrada,
        estadoSaida,
        descricaoEntrada: itemEntrada?.descricao ?? '',
        descricaoSaida: itemSaida?.descricao ?? '',
        piorou,
        fotosEntrada: itemEntrada ? fotos.filter((f) => f.targetType === 'item' && f.targetId === itemEntrada.id) : [],
        fotosSaida: itemSaida ? fotos.filter((f) => f.targetType === 'item' && f.targetId === itemSaida.id) : [],
      }
    })

    return {
      chave,
      nome: comodoEntrada ? nomeComodo(comodoEntrada) : nomeComodo(comodoSaida!),
      itens: itensComparados,
      piorou: itensComparados.some((item) => item.piorou),
    }
  })
}
