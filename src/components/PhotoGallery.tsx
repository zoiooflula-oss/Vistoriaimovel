import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { blobParaDataUrl } from '../services/image'
import type { Foto } from '../types'

interface Props {
  fotos: Foto[]
  onRemover: (fotoId: string) => void
  onLegendaChange: (foto: Foto, legenda: string) => void
}

function Thumb({ foto }: { foto: Foto }) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    let ativo = true
    blobParaDataUrl(foto.blob)
      .then((resultado) => {
        if (ativo) setUrl(resultado)
      })
      .catch(() => {
        if (ativo) setUrl('')
      })
    return () => {
      ativo = false
    }
  }, [foto.blob])

  if (!url) return <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
  return <img src={url} alt={foto.legenda || 'Foto da vistoria'} className="h-24 w-full rounded object-cover" />
}

export default function PhotoGallery({ fotos, onRemover, onLegendaChange }: Props) {
  if (fotos.length === 0) return null

  return (
    <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {fotos.map((foto) => (
        <div key={foto.id} className="rounded-lg border border-slate-200 bg-white p-2">
          <div className="relative">
            <Thumb foto={foto} />
            <button
              type="button"
              aria-label="Remover foto"
              className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600 shadow-sm hover:bg-white"
              onClick={() => onRemover(foto.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
          <input
            className="input mt-2 !px-2 !py-1 text-xs"
            placeholder="Legenda (opcional)"
            value={foto.legenda}
            onChange={(evento) => onLegendaChange(foto, evento.target.value)}
          />
        </div>
      ))}
    </div>
  )
}
