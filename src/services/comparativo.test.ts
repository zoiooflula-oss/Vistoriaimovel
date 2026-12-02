import { describe, expect, it } from 'vitest'
import { compararVistorias, itemPiorou } from './comparativo'
import type { Comodo, Foto, ItemComodo } from '../types'

function comodo(id: string, vistoriaId: string, nome: string): Comodo {
  return {
    id,
    vistoriaId,
    tipo: 'sala',
    nomePersonalizado: nome,
    observacoes: '',
    ordem: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function item(id: string, comodoId: string, nome: string, estado: ItemComodo['estado']): ItemComodo {
  return {
    id,
    comodoId,
    nome,
    estado,
    descricao: '',
    ordem: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('itemPiorou', () => {
  it('detecta piora de bom para danificado', () => {
    expect(itemPiorou('bom', 'danificado')).toBe(true)
  })

  it('detecta piora de bom para regular', () => {
    expect(itemPiorou('bom', 'regular')).toBe(true)
  })

  it('não marca melhora ou manutenção como piora', () => {
    expect(itemPiorou('bom', 'bom')).toBe(false)
    expect(itemPiorou('danificado', 'bom')).toBe(false)
    expect(itemPiorou('regular', 'regular')).toBe(false)
  })
})

describe('compararVistorias', () => {
  const fotos: Foto[] = []
  const itens = [
    item('i1', 'c-entrada', 'Parede', 'bom'),
    item('i2', 'c-saida', 'Parede', 'danificado'),
    item('i3', 'c-entrada', 'Piso', 'bom'),
    item('i4', 'c-saida', 'Piso', 'bom'),
  ]

  it('alinha cômodos pelo tipo e nome normalizado e destaca itens que pioraram', () => {
    const resultado = compararVistorias(
      [comodo('c-entrada', 'v1', 'Sala de Estar')],
      [comodo('c-saida', 'v2', '  sala de estar  ')],
      itens,
      fotos,
    )

    expect(resultado).toHaveLength(1)
    expect(resultado[0].nome).toBe('Sala de Estar')
    expect(resultado[0].itens).toHaveLength(2)
    const parede = resultado[0].itens.find((item) => item.nome === 'Parede')
    expect(parede?.piorou).toBe(true)
    expect(parede?.estadoEntrada).toBe('bom')
    expect(parede?.estadoSaida).toBe('danificado')
    const piso = resultado[0].itens.find((item) => item.nome === 'Piso')
    expect(piso?.piorou).toBe(false)
    expect(resultado[0].piorou).toBe(true)
  })

  it('inclui cômodos presentes em apenas uma das vistorias', () => {
    const resultado = compararVistorias(
      [comodo('c1', 'v1', 'Sala')],
      [],
      [item('i1', 'c1', 'Parede', 'bom')],
      fotos,
    )
    expect(resultado).toHaveLength(1)
    expect(resultado[0].itens[0].estadoSaida).toBeNull()
  })
})
