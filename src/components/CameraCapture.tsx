import { useRef, useState, type ChangeEvent } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { salvar, agora, newId } from '../db/repository'
import { comprimirImagem, verificarQuota } from '../services/image'
import type { Foto, TargetFoto } from '../types'

interface Props {
  targetType: TargetFoto
  targetId: string
  onFotoSalva: (foto: Foto) => void
  compacto?: boolean
}

export default function CameraCapture({ targetType, targetId, onFotoSalva, compacto }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState('')
  const [processando, setProcessando] = useState(false)

  async function handleArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    if (!arquivo) return
    setErro('')
    setProcessando(true)
    try {
      const status = await verificarQuota()
      if (!status.ok) throw new Error(status.mensagem)
      const blob = await comprimirImagem(arquivo)
      const timestamp = agora()
      const foto: Foto = {
        id: newId(),
        targetType,
        targetId,
        blob,
        legenda: '',
        dataHora: timestamp,
        ordem: Date.now(),
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      const salva = await salvar('fotos', foto)
      onFotoSalva(salva)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a foto.')
    } finally {
      setProcessando(false)
      evento.target.value = ''
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleArquivo}
      />
      <button
        type="button"
        className={compacto ? 'btn-secondary !px-3 !py-1.5 text-xs' : 'btn-secondary'}
        onClick={() => inputRef.current?.click()}
        disabled={processando}
      >
        {processando ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
        {processando ? 'Processando...' : 'Adicionar foto'}
      </button>
      {erro && <p className="mt-2 text-xs text-red-600">{erro}</p>}
    </div>
  )
}
