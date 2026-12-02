import { Trash2 } from 'lucide-react'
import CameraCapture from './CameraCapture'
import PhotoGallery from './PhotoGallery'
import { ESTADOS, labelTipoComodo } from '../db/templates'
import type { Comodo, Foto, ItemComodo } from '../types'

interface Props {
  comodo: Comodo
  itens: ItemComodo[]
  fotos: Foto[]
  onComodoChange: (patch: Partial<Comodo>) => void
  onItemChange: (itemId: string, patch: Partial<ItemComodo>) => void
  onRemoverComodo: () => void
  onFotoAdicionada: (foto: Foto) => void
  onFotoRemovida: (fotoId: string) => void
  onLegendaChange: (foto: Foto, legenda: string) => void
}

export default function RoomChecklist({
  comodo,
  itens,
  fotos,
  onComodoChange,
  onItemChange,
  onRemoverComodo,
  onFotoAdicionada,
  onFotoRemovida,
  onLegendaChange,
}: Props) {
  const fotosComodo = fotos.filter((foto) => foto.targetType === 'comodo' && foto.targetId === comodo.id)

  return (
    <section className="card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-700">{labelTipoComodo(comodo.tipo)}</p>
          <input
            className="input mt-2"
            placeholder="Nome personalizado (ex.: Quarto da frente)"
            value={comodo.nomePersonalizado}
            onChange={(evento) => onComodoChange({ nomePersonalizado: evento.target.value })}
          />
        </div>
        <button type="button" className="btn-secondary !px-2 !py-2 text-red-600" onClick={onRemoverComodo}>
          <Trash2 size={16} />
          <span className="hidden sm:inline">Remover cômodo</span>
        </button>
      </div>

      <label className="label mt-3">Observações do cômodo</label>
      <textarea
        className="input min-h-[70px] resize-y"
        placeholder="Descreva o estado geral do cômodo..."
        value={comodo.observacoes}
        onChange={(evento) => onComodoChange({ observacoes: evento.target.value })}
      />

      <div className="mt-3">
        <CameraCapture
          targetType="comodo"
          targetId={comodo.id}
          onFotoSalva={onFotoAdicionada}
          compacto
        />
        <PhotoGallery
          fotos={fotosComodo}
          onRemover={onFotoRemovida}
          onLegendaChange={onLegendaChange}
        />
      </div>

      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Checklist de itens</p>
        {itens.map((item) => {
          const fotosItem = fotos.filter(
            (foto) => foto.targetType === 'item' && foto.targetId === item.id,
          )
          return (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-800">{item.nome}</span>
                <select
                  className="input !w-auto !py-1.5 text-xs"
                  value={item.estado}
                  onChange={(evento) =>
                    onItemChange(item.id, { estado: evento.target.value as ItemComodo['estado'] })
                  }
                >
                  {ESTADOS.map((estado) => (
                    <option key={estado.value} value={estado.value}>
                      {estado.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                className="input mt-2 !py-1.5 text-xs"
                placeholder="Descrição / detalhes do item"
                value={item.descricao}
                onChange={(evento) => onItemChange(item.id, { descricao: evento.target.value })}
              />
              <div className="mt-2">
                <CameraCapture
                  targetType="item"
                  targetId={item.id}
                  onFotoSalva={onFotoAdicionada}
                  compacto
                />
                <PhotoGallery
                  fotos={fotosItem}
                  onRemover={onFotoRemovida}
                  onLegendaChange={onLegendaChange}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
