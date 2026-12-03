import Dexie, { type EntityTable } from 'dexie'
import type {
  Assinatura,
  Comodo,
  Configuracao,
  Contrato,
  EventoVistoria,
  Foto,
  Imobiliaria,
  Imovel,
  ItemComodo,
  Locador,
  Locatario,
  Vistoria,
} from '../types'

class VistoriaDB extends Dexie {
  imobiliarias!: EntityTable<Imobiliaria, 'id'>
  imoveis!: EntityTable<Imovel, 'id'>
  locadores!: EntityTable<Locador, 'id'>
  locatarios!: EntityTable<Locatario, 'id'>
  contratos!: EntityTable<Contrato, 'id'>
  vistorias!: EntityTable<Vistoria, 'id'>
  comodos!: EntityTable<Comodo, 'id'>
  itensComodo!: EntityTable<ItemComodo, 'id'>
  fotos!: EntityTable<Foto, 'id'>
  assinaturas!: EntityTable<Assinatura, 'id'>
  eventosVistoria!: EntityTable<EventoVistoria, 'id'>
  config!: EntityTable<Configuracao, 'chave'>

  constructor() {
    super('VistoriaFacilDB')
    this.version(1).stores({
      imobiliarias: 'id, createdAt, updatedAt, nome',
      imoveis: 'id, createdAt, updatedAt, cidade',
      locadores: 'id, createdAt, updatedAt, nome',
      locatarios: 'id, createdAt, updatedAt, nome',
      contratos: 'id, createdAt, updatedAt, contratoId, numero, imovelId, locadorId, locatarioId, imobiliariaId',
      vistorias: 'id, createdAt, updatedAt, contratoId, tipo, status, data',
      comodos: 'id, createdAt, updatedAt, vistoriaId, tipo, ordem',
      itensComodo: 'id, createdAt, updatedAt, comodoId, ordem',
      fotos: 'id, createdAt, updatedAt, targetType, targetId, ordem',
      assinaturas: 'id, createdAt, updatedAt, vistoriaId, papel',
      config: 'chave',
    })
    this.version(2).stores({
      eventosVistoria: 'id, vistoriaId, tipo, dataHora, createdAt, updatedAt',
    })
  }
}

export const db = new VistoriaDB()
