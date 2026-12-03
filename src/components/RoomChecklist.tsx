import { useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import CameraCapture from './CameraCapture'
import PhotoGallery from './PhotoGallery'
import { ESTADOS, labelTipoComodo } from '../db/templates'
import type { Comodo, EstadoItem, Foto, ItemComodo } from '../types'

interface Props {
  comodo: Comodo
  itens: ItemComodo[]
  fotos: Foto[]
  expandido: boolean
  onToggle: () => void
  onComodoChange: (patch: Partial<Comodo>) => void
  onItemChange: (itemId: string, patch: Partial<ItemComodo>) => void
  onRemoverComodo: () => void
  onFotoAdicionada: (foto: Foto) => void
  onFotoRemovida: (fotoId: string) => void
  onLegendaChange: (foto: Foto, legenda: string) => void
}

const ROTULO_ESTADO: Record<EstadoItem, string> = {
  bom: 'Bom',
  regular: 'Regular',
  danificado: 'Danificado',
}

const COR_ESTADO: Record<EstadoItem, string> = {
  bom: 'bg-emerald-100 text-emerald-700',
  regular: 'bg-amber-100 text-amber-700',
  danificado: 'bg-red-100 text-red-700',
}

export default function RoomChecklist({
  comodo,
  itens,
  fotos,
  expandido,
  onToggle,
  onComodoChange,
  onItemChange,
  onRemoverComodo,
  onFotoAdicionada,
  onFotoRemovida,
  onLegendaChange,
}: Props) {
  const [itensAbertos, setItensAbertos] = useState<Set<string>>(new Set())

  const fotosComodo = fotos.filter((foto) => foto.targetType === 'comodo' && foto.targetId === comodo.id)
  const problemas = itens.filter((item) => item.estado !== 'bom').length

  function alternarItem(id: string) {
    setItensAbertos((abertos) => {
      const novo = new Set(abertos)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  function alternarTodosItens() {
    setItensAbertos((abertos) => (abertos.size === itens.length ? new Set() : new Set(itens.map((item) => item.id))))
  }

  return (
    <section id={`comodo-${comodo.id}`} className="card overflow-hidden">
      <div className="flex items-start gap-2 p-4">
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onToggle} aria-expanded={expandido}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-brand-700">{labelTipoComodo(comodo.tipo)}</span>
            {problemas > 0 && (
              <span className="badge bg-red-100 text-red-700">{problemas} com problema</span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {comodo.nomePersonalizado.trim() || 'Sem nome personalizado'}
          </p>
          <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-400">
            <span>{itens.length} itens</span>
            <span>{fotos.length} fotos</span>
          </div>
        </button>
        <button
          type="button"
          aria-label="Recolher/expandir cômodo"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          onClick={onToggle}
        >
          <ChevronDown size={18} className={`transition-transform ${expandido ? 'rotate-180' : ''}`} />
        </button>
        <button
          type="button"
          aria-label="Remover cômodo"
          className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
          onClick={onRemoverComodo}
        >
          <Trash2 size={17} />
        </button>
      </div>

      {expandido && (
        <div className="border-t border-slate-100 p-4 pt-3">
          <input
            className="input"
            placeholder="Nome personalizado (ex.: Quarto da frente)"
            value={comodo.nomePersonalizado}
            onChange={(evento) => onComodoChange({ nomePersonalizado: evento.target.value })}
          />

          <label className="label mt-3">Observações do cômodo</label>
          <textarea
            className="input min-h-[60px] resize-y"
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

          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Checklist de itens
              </p>
              <button type="button" className="text-xs text-brand-600 hover:underline" onClick={alternarTodosItens}>
                {itensAbertos.size === itens.length ? 'Recolher todos' : 'Expandir todos'}
              </button>
            </div>

            <div className="mt-2 space-y-2">
              {itens.map((item) => {
                const fotosItem = fotos.filter(
                  (foto) => foto.targetType === 'item' && foto.targetId === item.id,
                )
                const aberto = itensAbertos.has(item.id)
                return (
                  <div key={item.id} className="rounded-lg border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 p-2.5 text-left"
                      onClick={() => alternarItem(item.id)}
                      aria-expanded={aberto}
                    >
                      <span className="truncate text-sm font-medium text-slate-800">{item.nome}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        {fotosItem.length > 0 && (
                          <span className="text-[11px] text-slate-400">{fotosItem.length} foto(s)</span>
                        )}
                        <span className={`badge ${COR_ESTADO[item.estado]}`}>{ROTULO_ESTADO[item.estado]}</span>
                        <ChevronDown size={15} className={`text-slate-400 transition-transform ${aberto ? 'rotate-180' : ''}`} />
                      </span>
                    </button>

                    {aberto && (
                      <div className="border-t border-slate-200 p-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            className="input !w-auto !py-1.5 text-xs"
                            value={item.estado}
                            onChange={(evento) =>
                              onItemChange(item.id, { estado: evento.target.value as EstadoItem })
                            }
                          >
                            {ESTADOS.map((estado) => (
                              <option key={estado.value} value={estado.value}>
                                {estado.label}
                              </option>
                            ))}
                          </select>
                          <CameraCapture
                            targetType="item"
                            targetId={item.id}
                            onFotoSalva={onFotoAdicionada}
                            compacto
                          />
                        </div>
                        <input
                          className="input mt-2 !py-1.5 text-xs"
                          placeholder="Descrição / detalhes do item"
                          value={item.descricao}
                          onChange={(evento) => onItemChange(item.id, { descricao: evento.target.value })}
                        />
                        <PhotoGallery
                          fotos={fotosItem}
                          onRemover={onFotoRemovida}
                          onLegendaChange={onLegendaChange}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
