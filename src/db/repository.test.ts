import { describe, expect, it } from 'vitest'
import { db } from './schema'
import { excluirVistoria, salvar } from './repository'
import type { Comodo, Foto, ItemComodo, Vistoria } from '../types'

const timestamp = '2026-01-01T00:00:00.000Z'

describe('exclusão em cascata', () => {
  it('remove cômodos, itens, fotos e assinaturas junto com a vistoria', async () => {
    await Promise.all([
      db.vistorias.clear(),
      db.comodos.clear(),
      db.itensComodo.clear(),
      db.fotos.clear(),
      db.assinaturas.clear(),
      db.eventosVistoria.clear(),
    ])

    const vistoria: Vistoria = {
      id: 'v1',
      tipo: 'entrada',
      contratoId: 'c1',
      data: timestamp,
      inspetor: 'João',
      status: 'rascunho',
      observacoesGerais: '',
      etapaAtual: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const comodo: Comodo = {
      id: 'co1',
      vistoriaId: 'v1',
      tipo: 'sala',
      nomePersonalizado: '',
      observacoes: '',
      ordem: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const item: ItemComodo = {
      id: 'i1',
      comodoId: 'co1',
      nome: 'Parede',
      estado: 'bom',
      descricao: '',
      ordem: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const foto: Foto = {
      id: 'f1',
      targetType: 'item',
      targetId: 'i1',
      blob: new Blob(['abc']),
      legenda: '',
      dataHora: timestamp,
      ordem: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    await salvar('vistorias', vistoria)
    await salvar('comodos', comodo)
    await salvar('itensComodo', item)
    await salvar('fotos', foto)
    await db.assinaturas.put({
      id: 'a1',
      vistoriaId: 'v1',
      signatario: 'João',
      papel: 'inspetor',
      blob: new Blob(['abc']),
      dataHora: timestamp,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    await db.eventosVistoria.put({
      id: 'ev1',
      vistoriaId: 'v1',
      tipo: 'pausa',
      dataHora: timestamp,
      observacao: '',
      createdAt: timestamp,
      updatedAt: timestamp,
    })

    await excluirVistoria('v1')

    expect(await db.vistorias.count()).toBe(0)
    expect(await db.comodos.count()).toBe(0)
    expect(await db.itensComodo.count()).toBe(0)
    expect(await db.fotos.count()).toBe(0)
    expect(await db.assinaturas.count()).toBe(0)
    expect(await db.eventosVistoria.count()).toBe(0)
  })
})
