import { describe, expect, it } from 'vitest'
import { fmtData, fmtDataHora, hojeISO } from './format'

describe('formatação de datas', () => {
  it('interpreta datas YYYY-MM-DD no fuso local (sem deslocar um dia)', () => {
    expect(fmtData('2026-01-01')).toBe('01/01/2026')
    expect(fmtData('2026-12-31')).toBe('31/12/2026')
  })

  it('formata datas com hora', () => {
    expect(fmtDataHora('2026-01-01T12:30:00.000Z')).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)
  })

  it('retorna traço para valor vazio', () => {
    expect(fmtData('')).toBe('-')
  })

  it('gera a data de hoje no formato de input date', () => {
    expect(hojeISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
