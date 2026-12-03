import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Download, FileText, GitCompareArrows, Pencil, Play, Trash2 } from 'lucide-react'
import { buscarTodos, excluirVistoria } from '../db/repository'
import { labelTipoComodo } from '../db/templates'
import { baixarBlob, blobParaDataUrl } from '../services/image'
import { gerarPdfRelatorio } from '../services/pdf'
import { listarEventos, retomarVistoria } from '../services/vistoria'
import { fmtData, fmtDataHora } from '../utils/format'
import type {
  Assinatura,
  Comodo,
  Contrato,
  EventoVistoria,
  Foto,
  Imobiliaria,
  Imovel,
  ItemComodo,
  Locador,
  Locatario,
  Vistoria,
} from '../types'

interface Dados {
  vistoria: Vistoria
  contrato: Contrato
  imovel?: Imovel
  locador?: Locador
  locatario?: Locatario
  imobiliaria?: Imobiliaria
  comodos: Comodo[]
  itens: ItemComodo[]
  fotos: Foto[]
  assinaturas: Assinatura[]
  eventos: EventoVistoria[]
  todasVistorias: Vistoria[]
}

const ROTULO_ESTADO = { bom: 'Bom', regular: 'Regular', danificado: 'Danificado' }

function Thumb({ foto }: { foto: Foto }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let ativo = true
    void blobParaDataUrl(foto.blob).then((valor) => {
      if (ativo) setUrl(valor)
    })
    return () => {
      ativo = false
    }
  }, [foto.blob])
  if (!url) return null
  return (
    <figure className="w-32">
      <img src={url} alt={foto.legenda || 'Foto'} className="h-24 w-32 rounded object-cover" />
      {foto.legenda && <figcaption className="mt-1 text-[10px] text-slate-500">{foto.legenda}</figcaption>}
    </figure>
  )
}

export default function VistoriaDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  const [gerando, setGerando] = useState(false)

  useEffect(() => {
    void (async () => {
      const [vistorias, contratos, imoveis, locadores, locatarios, imobiliarias, comodos, itens, fotos, assinaturas] =
        await Promise.all([
          buscarTodos<Vistoria>('vistorias'),
          buscarTodos<Contrato>('contratos'),
          buscarTodos<Imovel>('imoveis'),
          buscarTodos<Locador>('locadores'),
          buscarTodos<Locatario>('locatarios'),
          buscarTodos<Imobiliaria>('imobiliarias'),
          buscarTodos<Comodo>('comodos'),
          buscarTodos<ItemComodo>('itensComodo'),
          buscarTodos<Foto>('fotos'),
          buscarTodos<Assinatura>('assinaturas'),
        ])
      const vistoria = vistorias.find((item) => item.id === id)
      if (!vistoria) {
        setDados(null)
        return
      }
      const contrato = contratos.find((item) => item.id === vistoria.contratoId)
      setDados({
        vistoria,
        contrato: contrato as Contrato,
        imovel: contrato ? imoveis.find((item) => item.id === contrato.imovelId) : undefined,
        locador: contrato ? locadores.find((item) => item.id === contrato.locadorId) : undefined,
        locatario: contrato ? locatarios.find((item) => item.id === contrato.locatarioId) : undefined,
        imobiliaria: contrato ? imobiliarias.find((item) => item.id === contrato.imobiliariaId) : undefined,
        comodos: comodos.filter((item) => item.vistoriaId === vistoria.id).sort((a, b) => a.ordem - b.ordem),
        itens,
        fotos,
        assinaturas: assinaturas.filter((item) => item.vistoriaId === vistoria.id),
        eventos: await listarEventos(vistoria.id),
        todasVistorias: vistorias,
      })
    })()
  }, [id])

  async function gerarPdf() {
    if (!dados) return
    setGerando(true)
    setErro('')
    try {
      const blob = await gerarPdfRelatorio({
        vistoria: dados.vistoria,
        contrato: dados.contrato,
        imovel: dados.imovel as Imovel,
        locador: dados.locador as Locador,
        locatario: dados.locatario as Locatario,
        imobiliaria: dados.imobiliaria,
        comodos: dados.comodos,
        itens: dados.itens,
        fotos: dados.fotos,
        assinaturas: dados.assinaturas,
        eventos: dados.eventos,
      })
      baixarBlob(blob, `relatorio-${dados.vistoria.tipo}-${fmtData(dados.vistoria.data).replace(/\//g, '-')}.pdf`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao gerar o PDF.')
    } finally {
      setGerando(false)
    }
  }

  async function retomar() {
    if (!id) return
    await retomarVistoria(id)
    navigate(`/vistoria/${id}/editar`)
  }

  async function remover() {
    if (!id || !window.confirm('Excluir esta vistoria e todas as fotos associadas?')) return
    await excluirVistoria(id)
    navigate('/')
  }

  if (!dados) {
    return <div className="card p-8 text-center text-sm text-slate-500">Vistoria não encontrada.</div>
  }

  const { vistoria, contrato } = dados
  const temPar = dados.todasVistorias.some(
    (item) => item.contratoId === contrato.id && item.id !== vistoria.id && item.status === 'concluida',
  )

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              Vistoria de {vistoria.tipo === 'entrada' ? 'entrada' : 'saída'}
            </h1>
            <span className={`badge ${
              vistoria.status === 'concluida'
                ? 'bg-emerald-100 text-emerald-700'
                : vistoria.status === 'paralisada'
                  ? 'bg-orange-100 text-orange-700'
                  : 'bg-slate-100 text-slate-600'
            }`}>
              {vistoria.status === 'concluida'
                ? 'Concluída'
                : vistoria.status === 'paralisada'
                  ? 'Paralisada'
                  : 'Rascunho'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {dados.imovel?.endereco || 'Imóvel sem endereço'} · {fmtData(vistoria.data)} · {vistoria.inspetor || 'Sem inspetor'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {vistoria.status === 'paralisada' && (
            <button className="btn-primary" onClick={() => void retomar()}>
              <Play size={16} /> Retomar
            </button>
          )}
          {vistoria.status !== 'concluida' && (
            <Link className="btn-secondary" to={`/vistoria/${vistoria.id}/editar`}>
              <Pencil size={16} /> Editar
            </Link>
          )}
          {temPar && (
            <Link className="btn-secondary" to="/comparar">
              <GitCompareArrows size={16} /> Comparar
            </Link>
          )}
          <button className="btn-primary" onClick={() => void gerarPdf()} disabled={gerando}>
            <Download size={16} /> {gerando ? 'Gerando...' : 'Gerar PDF'}
          </button>
          <button className="btn-secondary !px-3 text-red-600" onClick={() => void remover()}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {erro && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}

      {dados.eventos.length > 0 && (
        <section className="card mt-6 p-5">
          <h2 className="text-sm font-semibold text-slate-800">Histórico de pausa e retomada</h2>
          <ol className="mt-3 space-y-2">
            {dados.eventos.map((evento) => (
              <li key={evento.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className={`badge ${
                  evento.tipo === 'pausa'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {evento.tipo === 'pausa' ? 'Paralisada' : 'Retomada'}
                </span>
                <span className="text-slate-600">{fmtDataHora(evento.dataHora)}</span>
                {evento.observacao && <span className="text-xs text-slate-500">— {evento.observacao}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card mt-6 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <FileText size={16} /> Dados da locação
        </h2>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <p><span className="text-slate-500">Contrato:</span> {contrato.numero}</p>
          <p><span className="text-slate-500">Período:</span> {fmtData(contrato.inicio)} a {fmtData(contrato.fim)}</p>
          <p><span className="text-slate-500">Locador:</span> {dados.locador?.nome || '-'}</p>
          <p><span className="text-slate-500">Locatário:</span> {dados.locatario?.nome || '-'}</p>
          <p><span className="text-slate-500">Imobiliária:</span> {dados.imobiliaria?.nome || '-'}</p>
          <p><span className="text-slate-500">Aluguel:</span> {contrato.valorAluguel || '-'}</p>
        </div>
      </section>

      {vistoria.observacoesGerais && (
        <section className="card mt-4 p-5">
          <h2 className="text-sm font-semibold text-slate-800">Observações gerais</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{vistoria.observacoesGerais}</p>
        </section>
      )}

      <div className="mt-6 space-y-4">
        {dados.comodos.map((comodo) => {
          const itens = dados.itens.filter((item) => item.comodoId === comodo.id)
          const fotosComodo = dados.fotos.filter(
            (foto) => foto.targetType === 'comodo' && foto.targetId === comodo.id,
          )
          return (
            <section key={comodo.id} className="card p-5">
              <h2 className="font-semibold text-brand-700">
                {comodo.nomePersonalizado || labelTipoComodo(comodo.tipo)}
              </h2>
              {comodo.observacoes && <p className="mt-1 text-sm text-slate-600">{comodo.observacoes}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {fotosComodo.map((foto) => <Thumb key={foto.id} foto={foto} />)}
              </div>
              <div className="mt-4 space-y-2">
                {itens.map((item) => {
                  const fotos = dados.fotos.filter(
                    (foto) => foto.targetType === 'item' && foto.targetId === item.id,
                  )
                  return (
                    <div key={item.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium">{item.nome}</span>
                        <span className={`badge ${
                          item.estado === 'bom'
                            ? 'bg-emerald-100 text-emerald-700'
                            : item.estado === 'regular'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                        }`}>
                          {ROTULO_ESTADO[item.estado]}
                        </span>
                      </div>
                      {item.descricao && <p className="mt-1 text-xs text-slate-600">{item.descricao}</p>}
                      <div className="mt-2 flex flex-wrap gap-2">
                        {fotos.map((foto) => <Thumb key={foto.id} foto={foto} />)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      {dados.assinaturas.length > 0 && (
        <section className="card mt-6 p-5">
          <h2 className="text-sm font-semibold text-slate-800">Assinaturas</h2>
          <div className="mt-3 flex flex-wrap gap-6">
            {dados.assinaturas.map((assinatura) => (
              <AssinaturaItem key={assinatura.id} assinatura={assinatura} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function AssinaturaItem({ assinatura }: { assinatura: Assinatura }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let ativo = true
    void blobParaDataUrl(assinatura.blob).then((valor) => {
      if (ativo) setUrl(valor)
    })
    return () => {
      ativo = false
    }
  }, [assinatura.blob])
  return (
    <div>
      {url ? <img src={url} alt="Assinatura" className="h-20 w-48 object-contain" /> : null}
      <p className="mt-1 text-xs font-medium text-slate-600">{assinatura.signatario}</p>
      <p className="text-[10px] text-slate-400">{fmtDataHora(assinatura.dataHora)}</p>
    </div>
  )
}
