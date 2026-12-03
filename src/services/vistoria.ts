import { db } from '../db/schema'
import { agora, buscarPorId, newId, salvar } from '../db/repository'
import type { EventoVistoria, TipoEventoVistoria, Vistoria } from '../types'

export async function listarEventos(vistoriaId: string): Promise<EventoVistoria[]> {
  const eventos = await db.eventosVistoria.where('vistoriaId').equals(vistoriaId).toArray()
  return eventos.sort((a, b) => a.dataHora.localeCompare(b.dataHora))
}

async function registrarEvento(
  vistoriaId: string,
  tipo: TipoEventoVistoria,
  observacao = '',
): Promise<EventoVistoria> {
  const timestamp = agora()
  const evento: EventoVistoria = {
    id: newId(),
    vistoriaId,
    tipo,
    dataHora: timestamp,
    observacao,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  return salvar('eventosVistoria', evento)
}

export async function pausarVistoria(
  id: string,
  patch: Partial<Vistoria> = {},
): Promise<EventoVistoria> {
  const atual = await buscarPorId<Vistoria>('vistorias', id)
  if (!atual) throw new Error('Vistoria não encontrada.')
  await salvar('vistorias', { ...atual, ...patch, status: 'paralisada' })
  return registrarEvento(id, 'pausa')
}

export async function retomarVistoria(id: string): Promise<EventoVistoria> {
  const atual = await buscarPorId<Vistoria>('vistorias', id)
  if (!atual) throw new Error('Vistoria não encontrada.')
  await salvar('vistorias', { ...atual, status: 'rascunho' })
  return registrarEvento(id, 'retomada')
}
