import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { db } from '../db/schema'
import { salvar } from '../db/repository'
import {
  gerarBackup,
  importarBackup,
  serializar,
  restaurarBlobs,
} from './exportImport'
import type { Foto, Imovel, Vistoria } from '../types'

const timestamp = '2026-01-01T00:00:00.000Z'

async function blobParaBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer()
  return new Promise((resolve, reject) => {
    const leitor = new FileReader()
    leitor.onload = () => resolve(leitor.result as ArrayBuffer)
    leitor.onerror = () => reject(new Error('Falha ao ler blob'))
    leitor.readAsArrayBuffer(blob)
  })
}

async function limpar(): Promise<void> {
  await Promise.all([
    db.imobiliarias.clear(),
    db.imoveis.clear(),
    db.locadores.clear(),
    db.locatarios.clear(),
    db.contratos.clear(),
    db.vistorias.clear(),
    db.comodos.clear(),
    db.itensComodo.clear(),
    db.fotos.clear(),
    db.assinaturas.clear(),
    db.config.clear(),
  ])
}

describe('backup (exportar/importar)', () => {
  it('preserva registros e blobs em uma rodada completa', async () => {
    await limpar()
    const imovel: Imovel = {
      id: 'imovel-1',
      endereco: 'Rua das Flores, 10',
      complemento: '',
      cidade: 'São Paulo',
      uf: 'SP',
      cep: '01000-000',
      tipo: 'Apartamento',
      area: '70',
      caracteristicas: '2 quartos',
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const vistoria: Vistoria = {
      id: 'vistoria-1',
      tipo: 'entrada',
      contratoId: 'contrato-1',
      data: timestamp,
      inspetor: 'João',
      status: 'concluida',
      observacoesGerais: 'Tudo ok',
      etapaAtual: 5,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const foto: Foto = {
      id: 'foto-1',
      targetType: 'comodo',
      targetId: 'comodo-1',
      blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' }),
      legenda: 'Parede da sala',
      dataHora: timestamp,
      ordem: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    await salvar('imoveis', imovel)
    await salvar('vistorias', vistoria)
    await salvar('fotos', foto)

    const { blob } = await gerarBackup()
    await limpar()
    expect(await db.imoveis.count()).toBe(0)

    const resultado = await importarBackup(blob, 'substituir')
    expect(resultado.inseridos).toBeGreaterThanOrEqual(3)
    expect(await db.imoveis.get('imovel-1')).toMatchObject({ endereco: 'Rua das Flores, 10' })
    expect(await db.fotos.count()).toBe(1)
    expect((await db.fotos.get('foto-1'))?.legenda).toBe('Parede da sala')
  })

  it('serializa e restaura blobs com seus bytes e tipo MIME', async () => {
    const original = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' })
    const serializado = serializar([{ id: 'f1', blob: original, legenda: 'foto' }])
    expect(serializado[0].blob).toBe('__BLOB__image/jpeg')

    const zip = new JSZip()
    zip.file('arquivos/fotos-f1-blob.bin', await blobParaBuffer(original))
    const restaurado = await restaurarBlobs(zip, 'fotos', serializado)

    const blob = restaurado[0].blob as Blob
    expect(blob.type).toBe('image/jpeg')
    expect((await blobParaBuffer(blob)).byteLength).toBe(3)
  })

  it('mescla preservando o registro mais recente', async () => {
    await limpar()
    await db.imoveis.put({
      id: 'imovel-1',
      endereco: 'Endereço antigo',
      complemento: '',
      cidade: '',
      uf: '',
      cep: '',
      tipo: '',
      area: '',
      caracteristicas: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })

    const novo: Imovel = {
      id: 'imovel-1',
      endereco: 'Endereço novo',
      complemento: '',
      cidade: '',
      uf: '',
      cep: '',
      tipo: '',
      area: '',
      caracteristicas: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    }
    await db.imoveis.put(novo)
    const { blob } = await gerarBackup()

    await db.imoveis.put({
      ...novo,
      endereco: 'Endereço local mais novo',
      updatedAt: '2026-12-01T00:00:00.000Z',
    })
    const resultado = await importarBackup(blob, 'mesclar')

    expect(resultado.atualizados).toBe(0)
    expect(resultado.ignorados).toBeGreaterThanOrEqual(1)
    expect((await db.imoveis.get('imovel-1'))?.endereco).toBe('Endereço local mais novo')
  })

  it('rejeita um arquivo que não é um backup válido', async () => {
    await expect(importarBackup(new Blob(['invalido']), 'substituir')).rejects.toThrow(
      /manifest|inválido/i,
    )
  })
})
