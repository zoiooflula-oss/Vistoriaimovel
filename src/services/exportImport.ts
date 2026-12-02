import JSZip from 'jszip'
import { db } from '../db/schema'
import { exportarTudo, substituirTudo } from '../db/repository'
import { TABELAS, type ExportData, type NomeTabela } from '../types'

export const FORMATO_VERSAO = 1
export const APP_VERSAO = '0.1.0'

export type Registro = Record<string, unknown>
type ModoImportacao = 'mesclar' | 'substituir'

interface Manifest {
  formato: number
  appVersao: string
  exportadoEm: string
  contagens: Record<string, number>
}

export interface ResultadoImportacao {
  inseridos: number
  atualizados: number
  ignorados: number
  erros: string[]
}

function chaveDo(registro: Registro): string {
  return String(registro.id ?? registro.chave ?? '')
}

/** `Blob.arrayBuffer` não existe em navegadores antigos nem no jsdom. */
function paraArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer()
  return new Promise((resolve, reject) => {
    const leitor = new FileReader()
    leitor.onload = () => resolve(leitor.result as ArrayBuffer)
    leitor.onerror = () => reject(new Error('Falha ao ler o arquivo.'))
    leitor.readAsArrayBuffer(blob)
  })
}

export function serializar(registros: Registro[]): Registro[] {
  return registros.map((registro) => {
    const copia: Registro = { ...registro }
    for (const [campo, valor] of Object.entries(copia)) {
      if (valor instanceof Blob) {
        copia[campo] = `__BLOB__${valor.type || 'application/octet-stream'}`
      }
    }
    return copia
  })
}

async function escreverBlobs(zip: JSZip, tabela: NomeTabela, registros: Registro[]): Promise<void> {
  for (const registro of registros) {
    const chave = chaveDo(registro)
    if (!chave) continue
    for (const [campo, valor] of Object.entries(registro)) {
      if (valor instanceof Blob) {
        zip.file(`arquivos/${tabela}-${chave}-${campo}.bin`, await paraArrayBuffer(valor))
      }
    }
  }
}

export async function restaurarBlobs(
  zip: JSZip,
  tabela: NomeTabela,
  registros: Registro[],
): Promise<Registro[]> {
  return Promise.all(
    registros.map(async (registro) => {
      const copia: Registro = { ...registro }
      const chave = chaveDo(registro)
      for (const [campo, valor] of Object.entries(copia)) {
        if (typeof valor === 'string' && valor.startsWith('__BLOB__')) {
          const mime = valor.slice('__BLOB__'.length) || 'application/octet-stream'
          const arquivo = zip.file(`arquivos/${tabela}-${chave}-${campo}.bin`)
          copia[campo] = arquivo
            ? new Blob([await arquivo.async('arraybuffer')], { type: mime })
            : new Blob([], { type: mime })
        }
      }
      return copia
    }),
  )
}

export async function gerarBackup(): Promise<{ blob: Blob; nomeArquivo: string }> {
  const dados = await exportarTudo()
  const zip = new JSZip()

  const contagens: Record<string, number> = {}
  for (const tabela of TABELAS) {
    const registros = dados[tabela] as unknown as Registro[]
    contagens[tabela] = registros.length
    zip.file(`dados/${tabela}.json`, JSON.stringify(serializar(registros)))
    await escreverBlobs(zip, tabela, registros)
  }

  const manifest: Manifest = {
    formato: FORMATO_VERSAO,
    appVersao: APP_VERSAO,
    exportadoEm: new Date().toISOString(),
    contagens,
  }
  zip.file('manifest.json', JSON.stringify(manifest, null, 2))

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
  const data = new Date().toISOString().slice(0, 10)
  return { blob, nomeArquivo: `vistoria-backup-${data}.zip` }
}

export async function importarBackup(
  arquivo: Blob,
  modo: ModoImportacao,
): Promise<ResultadoImportacao> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(await paraArrayBuffer(arquivo))
  } catch (e) {
    throw new Error(
      `Arquivo inválido: não foi possível abrir o ZIP. ${e instanceof Error ? e.message : String(e)}`,
    )
  }

  const arquivoManifest = zip.file('manifest.json')
  if (!arquivoManifest) {
    throw new Error('Arquivo inválido: manifest.json não encontrado.')
  }

  let manifest: Manifest
  try {
    manifest = JSON.parse(await arquivoManifest.async('string')) as Manifest
  } catch {
    throw new Error('Arquivo inválido: manifest.json corrompido.')
  }

  if (manifest.formato !== FORMATO_VERSAO) {
    throw new Error(
      `Backup incompatível: formato ${manifest.formato}, esperado ${FORMATO_VERSAO}.`,
    )
  }

  const dados: Record<string, Registro[]> = {}
  for (const tabela of TABELAS) {
    const arquivoDados = zip.file(`dados/${tabela}.json`)
    let registros: Registro[] = []
    if (arquivoDados) {
      try {
        const parseado: unknown = JSON.parse(await arquivoDados.async('string'))
        if (Array.isArray(parseado)) registros = parseado as Registro[]
      } catch {
        throw new Error(`Arquivo inválido: dados de ${tabela} corrompidos.`)
      }
    }
    dados[tabela] = await restaurarBlobs(zip, tabela, registros)
  }

  if (modo === 'substituir') {
    await substituirTudo(dados as unknown as ExportData)
    const total = TABELAS.reduce((soma, tabela) => soma + dados[tabela].length, 0)
    return { inseridos: total, atualizados: 0, ignorados: 0, erros: [] }
  }

  const resultado: ResultadoImportacao = {
    inseridos: 0,
    atualizados: 0,
    ignorados: 0,
    erros: [],
  }

  for (const tabela of TABELAS) {
    const tabelaDb = db.table(tabela)
    for (const registro of dados[tabela]) {
      const chave = chaveDo(registro)
      if (!chave) {
        resultado.erros.push(`Registro sem identificador em ${tabela} foi ignorado.`)
        continue
      }
      const atual = (await tabelaDb.get(chave)) as Registro | undefined
      if (!atual) {
        await tabelaDb.put(registro)
        resultado.inseridos += 1
        continue
      }
      const atualTimestamp = String(atual.updatedAt ?? '')
      const novoTimestamp = String(registro.updatedAt ?? '')
      if (novoTimestamp > atualTimestamp) {
        await tabelaDb.put(registro)
        resultado.atualizados += 1
      } else {
        resultado.ignorados += 1
      }
    }
  }

  return resultado
}

export function contagensDoBackup(manifest: Manifest): Record<string, number> {
  return manifest.contagens
}
