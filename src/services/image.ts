import imageCompression from 'browser-image-compression'

export async function comprimirImagem(arquivo: File | Blob): Promise<Blob> {
  return imageCompression(arquivo as File, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    fileType: 'image/jpeg',
  })
}

function carregarImagem(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const imagem = new Image()
    imagem.onload = () => {
      URL.revokeObjectURL(url)
      resolve(imagem)
    }
    imagem.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Não foi possível ler a imagem.'))
    }
    imagem.src = url
  })
}

/** Converte qualquer blob de imagem para JPEG, formato aceito pelo gerador de PDF. */
export async function paraJpeg(blob: Blob, qualidade = 0.85): Promise<Blob> {
  if (blob.type === 'image/jpeg') return blob
  const imagem = await carregarImagem(blob)
  const canvas = document.createElement('canvas')
  canvas.width = imagem.naturalWidth
  canvas.height = imagem.naturalHeight
  const contexto = canvas.getContext('2d')
  if (!contexto) throw new Error('Canvas não disponível para converter a imagem.')
  contexto.fillStyle = '#ffffff'
  contexto.fillRect(0, 0, canvas.width, canvas.height)
  contexto.drawImage(imagem, 0, 0)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (resultado) => (resultado ? resolve(resultado) : reject(new Error('Falha ao converter imagem.'))),
      'image/jpeg',
      qualidade,
    )
  })
}

export async function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader()
    leitor.onload = () => resolve(String(leitor.result))
    leitor.onerror = () => reject(new Error('Falha ao ler a imagem.'))
    leitor.readAsDataURL(blob)
  })
}

export interface StatusQuota {
  ok: boolean
  percentual: number
  mensagem: string
}

export async function verificarQuota(): Promise<StatusQuota> {
  if (!navigator.storage?.estimate) {
    return { ok: true, percentual: 0, mensagem: 'Armazenamento não monitorado neste navegador.' }
  }
  const estimativa = await navigator.storage.estimate()
  const uso = estimativa.usage ?? 0
  const limite = estimativa.quota ?? 0
  if (!limite) {
    return { ok: true, percentual: 0, mensagem: 'Limite de armazenamento indefinido.' }
  }
  const percentual = uso / limite
  if (percentual >= 0.9) {
    return {
      ok: false,
      percentual,
      mensagem: 'Armazenamento do navegador quase cheio. Exporte um backup e remova fotos antigas.',
    }
  }
  return {
    ok: true,
    percentual,
    mensagem: `Armazenamento usado: ${Math.round(percentual * 100)}%.`,
  }
}

export function baixarBlob(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
