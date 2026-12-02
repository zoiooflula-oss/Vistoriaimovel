import { useRef, useState, type PointerEvent } from 'react'
import { Eraser, PenLine } from 'lucide-react'

interface Props {
  onSalvar: (blob: Blob) => void
  rotulo: string
}

export default function SignaturePad({ onSalvar, rotulo }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const desenhando = useRef(false)
  const [temDesenho, setTemDesenho] = useState(false)

  function posicao(evento: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!
    const retangulo = canvas.getBoundingClientRect()
    return {
      x: ((evento.clientX - retangulo.left) / retangulo.width) * canvas.width,
      y: ((evento.clientY - retangulo.top) / retangulo.height) * canvas.height,
    }
  }

  function iniciar(evento: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    const contexto = canvas.getContext('2d')
    if (!contexto) return
    canvas.setPointerCapture(evento.pointerId)
    const ponto = posicao(evento)
    contexto.beginPath()
    contexto.moveTo(ponto.x, ponto.y)
    contexto.lineWidth = 2.5
    contexto.lineCap = 'round'
    contexto.lineJoin = 'round'
    contexto.strokeStyle = '#0f172a'
    desenhando.current = true
    setTemDesenho(true)
  }

  function mover(evento: PointerEvent<HTMLCanvasElement>) {
    if (!desenhando.current) return
    const contexto = canvasRef.current?.getContext('2d')
    if (!contexto) return
    const ponto = posicao(evento)
    contexto.lineTo(ponto.x, ponto.y)
    contexto.stroke()
  }

  function finalizar() {
    desenhando.current = false
  }

  function limpar() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    setTemDesenho(false)
  }

  function salvar() {
    const canvas = canvasRef.current
    if (!canvas || !temDesenho) return
    canvas.toBlob((blob) => {
      if (blob) onSalvar(blob)
    }, 'image/png')
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="mb-2 text-xs font-semibold text-slate-600">{rotulo}</p>
      <canvas
        ref={canvasRef}
        width={600}
        height={160}
        className="h-28 w-full touch-none rounded border border-dashed border-slate-300 bg-slate-50"
        onPointerDown={iniciar}
        onPointerMove={mover}
        onPointerUp={finalizar}
        onPointerLeave={finalizar}
      />
      <div className="mt-2 flex gap-2">
        <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" onClick={limpar}>
          <Eraser size={14} /> Limpar
        </button>
        <button
          type="button"
          className="btn-primary !px-3 !py-1.5 text-xs"
          onClick={salvar}
          disabled={!temDesenho}
        >
          <PenLine size={14} /> Salvar assinatura
        </button>
      </div>
    </div>
  )
}
