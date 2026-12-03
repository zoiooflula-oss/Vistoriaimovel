import { db } from './schema'
import type { BaseEntity, ExportData, NomeTabela, TargetFoto } from '../types'

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

export function agora(): string {
  return new Date().toISOString()
}

function comTimestamps<T extends BaseEntity>(entidade: T, existe: boolean): T {
  const agoraISO = agora()
  return {
    ...entidade,
    createdAt: existe ? entidade.createdAt || agoraISO : agoraISO,
    updatedAt: agoraISO,
  }
}

export async function salvar<T extends BaseEntity>(tabela: NomeTabela, entidade: T): Promise<T> {
  const existente = await db.table(tabela).get(entidade.id)
  const registro = comTimestamps(entidade, Boolean(existente))
  await db.table(tabela).put(registro)
  return registro
}

export async function buscarTodos<T>(tabela: NomeTabela): Promise<T[]> {
  return (await db.table(tabela).toArray()) as T[]
}

export async function buscarPorId<T>(tabela: NomeTabela, id: string): Promise<T | undefined> {
  return (await db.table(tabela).get(id)) as T | undefined
}

export async function excluir(tabela: NomeTabela, id: string): Promise<void> {
  await db.table(tabela).delete(id)
}

export async function getConfig(chave: string, padrao = ''): Promise<string> {
  const registro = await db.config.get(chave)
  return registro?.valor ?? padrao
}

export async function setConfig(chave: string, valor: string): Promise<void> {
  await db.config.put({ chave, valor })
}

async function excluirFotosDe(ids: string[], tipo: TargetFoto): Promise<void> {
  if (ids.length === 0) return
  const fotos = await db.fotos.where('targetId').anyOf(ids).toArray()
  const alvo = fotos.filter((foto) => foto.targetType === tipo)
  if (alvo.length > 0) {
    await db.fotos.bulkDelete(alvo.map((foto) => foto.id))
  }
}

export async function excluirComodo(id: string): Promise<void> {
  await db.transaction('rw', db.comodos, db.itensComodo, db.fotos, async () => {
    const itens = await db.itensComodo.where('comodoId').equals(id).toArray()
    await excluirFotosDe(itens.map((item) => item.id), 'item')
    await excluirFotosDe([id], 'comodo')
    if (itens.length > 0) await db.itensComodo.bulkDelete(itens.map((item) => item.id))
    await db.comodos.delete(id)
  })
}

export async function excluirVistoria(id: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.vistorias, db.comodos, db.itensComodo, db.fotos, db.assinaturas, db.eventosVistoria],
    async () => {
    const comodos = await db.comodos.where('vistoriaId').equals(id).toArray()
    for (const comodo of comodos) {
      const itens = await db.itensComodo.where('comodoId').equals(comodo.id).toArray()
      await excluirFotosDe(itens.map((item) => item.id), 'item')
      await excluirFotosDe([comodo.id], 'comodo')
      if (itens.length > 0) await db.itensComodo.bulkDelete(itens.map((item) => item.id))
    }
    if (comodos.length > 0) await db.comodos.bulkDelete(comodos.map((comodo) => comodo.id))
    const assinaturas = await db.assinaturas.where('vistoriaId').equals(id).toArray()
    if (assinaturas.length > 0) await db.assinaturas.bulkDelete(assinaturas.map((a) => a.id))
    const eventos = await db.eventosVistoria.where('vistoriaId').equals(id).toArray()
    if (eventos.length > 0) await db.eventosVistoria.bulkDelete(eventos.map((evento) => evento.id))
    await db.vistorias.delete(id)
  })
}

export async function excluirContrato(id: string): Promise<void> {
  const vistorias = await db.vistorias.where('contratoId').equals(id).toArray()
  for (const vistoria of vistorias) {
    await excluirVistoria(vistoria.id)
  }
  await db.contratos.delete(id)
}

export async function exportarTudo(): Promise<ExportData> {
  const [
    imobiliarias,
    imoveis,
    locadores,
    locatarios,
    contratos,
    vistorias,
    comodos,
    itensComodo,
    fotos,
    assinaturas,
    eventosVistoria,
    config,
  ] = await Promise.all([
    db.imobiliarias.toArray(),
    db.imoveis.toArray(),
    db.locadores.toArray(),
    db.locatarios.toArray(),
    db.contratos.toArray(),
    db.vistorias.toArray(),
    db.comodos.toArray(),
    db.itensComodo.toArray(),
    db.fotos.toArray(),
    db.assinaturas.toArray(),
    db.eventosVistoria.toArray(),
    db.config.toArray(),
  ])

  return {
    imobiliarias,
    imoveis,
    locadores,
    locatarios,
    contratos,
    vistorias,
    comodos,
    itensComodo,
    fotos,
    assinaturas,
    eventosVistoria,
    config,
  }
}

export async function substituirTudo(dados: ExportData): Promise<void> {
  const tabelas = [
    db.imobiliarias,
    db.imoveis,
    db.locadores,
    db.locatarios,
    db.contratos,
    db.vistorias,
    db.comodos,
    db.itensComodo,
    db.fotos,
    db.assinaturas,
    db.eventosVistoria,
    db.config,
  ]

  await db.transaction('rw', tabelas, async () => {
    await Promise.all(tabelas.map((tabela) => tabela.clear()))
    await Promise.all([
      db.imobiliarias.bulkPut(dados.imobiliarias),
      db.imoveis.bulkPut(dados.imoveis),
      db.locadores.bulkPut(dados.locadores),
      db.locatarios.bulkPut(dados.locatarios),
      db.contratos.bulkPut(dados.contratos),
      db.vistorias.bulkPut(dados.vistorias),
      db.comodos.bulkPut(dados.comodos),
      db.itensComodo.bulkPut(dados.itensComodo),
      db.fotos.bulkPut(dados.fotos),
      db.assinaturas.bulkPut(dados.assinaturas),
      db.eventosVistoria.bulkPut(dados.eventosVistoria ?? []),
      db.config.bulkPut(dados.config),
    ])
  })
}
