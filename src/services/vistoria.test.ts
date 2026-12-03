import { describe, expect, it } from 'vitest'
import { db } from '../db/schema'
import { salvar } from '../db/repository'
import { listarEventos, pausarVistoria, retomarVistoria } from './vistoria'
import type { Vistoria } from '../types'

const timestamp = '2026-01-01T00:00:00.000Z'

async function criarVistoria(): Promise<Vistoria> {
  const vistoria: Vistoria = {
    id: `v-${Math.random().toString(36).slice(2)}`,
    tipo: 'entrada',
    contratoId: 'c1',
    data: timestamp,
    inspetor: 'João',
    status: 'rascunho',
    observacoesGerais: '',
    etapaAtual: 2,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  return salvar('vistorias', vistoria)
}

describe('pausa e retomada de vistoria', () => {
  it('pausa salvando o estado atual e registra o evento', async () => {
    const vistoria = await criarVistoria()
    await pausarVistoria(vistoria.id, { etapaAtual: 4, observacoesGerais: 'Pausada no quarto' })

    const salva = await db.vistorias.get(vistoria.id)
    expect(salva?.status).toBe('paralisada')
    expect(salva?.etapaAtual).toBe(4)
    expect(salva?.observacoesGerais).toBe('Pausada no quarto')

    const eventos = await listarEventos(vistoria.id)
    expect(eventos).toHaveLength(1)
    expect(eventos[0].tipo).toBe('pausa')
    expect(eventos[0].dataHora).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('retoma e mantém o histórico completo de ciclos', async () => {
    const vistoria = await criarVistoria()
    await pausarVistoria(vistoria.id, { etapaAtual: 3 })
    await retomarVistoria(vistoria.id)
    await pausarVistoria(vistoria.id, { etapaAtual: 5 })

    const salva = await db.vistorias.get(vistoria.id)
    expect(salva?.status).toBe('paralisada')
    expect(salva?.etapaAtual).toBe(5)

    const eventos = await listarEventos(vistoria.id)
    expect(eventos.map((evento) => evento.tipo)).toEqual(['pausa', 'retomada', 'pausa'])
  })

  it('rejeita pausar uma vistoria inexistente', async () => {
    await expect(pausarVistoria('inexistente')).rejects.toThrow(/não encontrada/i)
  })
})
