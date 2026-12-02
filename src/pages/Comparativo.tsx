import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, GitCompareArrows } from 'lucide-react'
import { buscarTodos } from '../db/repository'
import { compararVistorias, type ComodoComparado, type ItemComparado } from '../services/comparativo'
import { blobParaDataUrl } from '../services/image'
import { fmtData } from '../utils/format'
import type { Comodo, Contrato, Foto, Imovel, ItemComodo, Vistoria } from '../types'

const ROTULO: Record<string, string> = {
  bom: 'Bom',
  regular: 'Regular',
  danificado: 'Danificado',
}

function MiniFoto({ foto }: { foto: Foto }) {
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
  return <img src={url} alt={foto.legenda || 'Foto'} className="h-16 w-20 rounded object-cover" />
}

function LinhaItem({ item }: { item: ItemComparado }) {
  return (
    <div className={`rounded-lg border p-3 ${item.piorou ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          {item.piorou && <AlertTriangle size={15} className="text-red-600" />}
          {item.nome}
        </span>
        <div className="flex items-center gap-2 text-xs">
          <span className="badge bg-slate-100 text-slate-600">
            Entrada: {item.estadoEntrada ? ROTULO[item.estadoEntrada] : '—'}
          </span>
          <span>→</span>
          <span className={`badge ${item.piorou ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
            Saída: {item.estadoSaida ? ROTULO[item.estadoSaida] : '—'}
          </span>
        </div>
      </div>
      {(item.descricaoEntrada || item.descricaoSaida) && (
        <div className="mt-2 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
          <p><strong>Entrada:</strong> {item.descricaoEntrada || '-'}</p>
          <p><strong>Saída:</strong> {item.descricaoSaida || '-'}</p>
        </div>
      )}
      {(item.fotosEntrada.length > 0 || item.fotosSaida.length > 0) && (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-[10px] uppercase text-slate-500">Fotos na entrada</p>
            <div className="flex flex-wrap gap-1">
              {item.fotosEntrada.map((foto) => <MiniFoto key={foto.id} foto={foto} />)}
            </div>
          </div>
          <div>
            <p className="mb-1 text-[10px] uppercase text-slate-500">Fotos na saída</p>
            <div className="flex flex-wrap gap-1">
              {item.fotosSaida.map((foto) => <MiniFoto key={foto.id} foto={foto} />)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Comparativo() {
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [imoveis, setImoveis] = useState<Imovel[]>([])
  const [contratoId, setContratoId] = useState('')
  const [resultado, setResultado] = useState<ComodoComparado[]>([])
  const [vistorias, setVistorias] = useState<Vistoria[]>([])
  const [carregado, setCarregado] = useState(false)

  useEffect(() => {
    void (async () => {
      const [cs, ims] = await Promise.all([
        buscarTodos<Contrato>('contratos'),
        buscarTodos<Imovel>('imoveis'),
      ])
      setContratos(cs)
      setImoveis(ims)
    })()
  }, [])

  useEffect(() => {
    setResultado([])
    setVistorias([])
    setCarregado(false)
    if (!contratoId) return
    void (async () => {
      const [vs, comodos, itens, fotos] = await Promise.all([
        buscarTodos<Vistoria>('vistorias'),
        buscarTodos<Comodo>('comodos'),
        buscarTodos<ItemComodo>('itensComodo'),
        buscarTodos<Foto>('fotos'),
      ])
      const doContrato = vs.filter((item) => item.contratoId === contratoId && item.status === 'concluida')
      const entrada = doContrato.find((item) => item.tipo === 'entrada')
      const saida = doContrato.find((item) => item.tipo === 'saida')
      setVistorias(doContrato)
      if (!entrada || !saida) {
        setCarregado(true)
        return
      }
      const idsEntrada = new Set(comodos.filter((c) => c.vistoriaId === entrada.id).map((c) => c.id))
      const idsSaida = new Set(comodos.filter((c) => c.vistoriaId === saida.id).map((c) => c.id))
      setResultado(
        compararVistorias(
          comodos.filter((c) => idsEntrada.has(c.id)),
          comodos.filter((c) => idsSaida.has(c.id)),
          itens.filter((i) => idsEntrada.has(i.comodoId) || idsSaida.has(i.comodoId)),
          fotos,
        ),
      )
      setCarregado(true)
    })()
  }, [contratoId])

  const imovel = contratos.find((c) => c.id === contratoId)
    ? imoveis.find((i) => i.id === contratos.find((c) => c.id === contratoId)!.imovelId)
    : undefined
  const piorados = resultado.reduce((total, comodo) => total + comodo.itens.filter((i) => i.piorou).length, 0)

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Comparativo entrada × saída</h1>
      <p className="mt-1 text-sm text-slate-500">
        Veja o que mudou entre a vistoria de entrada e a de saída de cada imóvel.
      </p>

      <section className="card mt-6 p-5">
        <label className="label" htmlFor="contratoComparar">Contrato</label>
        <select id="contratoComparar" className="input max-w-xl" value={contratoId} onChange={(e) => setContratoId(e.target.value)}>
          <option value="">Selecione um contrato</option>
          {contratos.map((item) => {
            const endereco = imoveis.find((im) => im.id === item.imovelId)?.endereco ?? ''
            return <option key={item.id} value={item.id}>{item.numero} — {endereco}</option>
          })}
        </select>
        {imovel && <p className="mt-2 text-xs text-slate-500">{imovel.endereco}</p>}
      </section>

      {contratoId && carregado && vistorias.length < 2 && (
        <div className="card mt-6 p-8 text-center">
          <GitCompareArrows size={28} className="mx-auto text-slate-400" />
          <p className="mt-3 text-sm text-slate-600">
            É necessário ter uma vistoria de entrada e outra de saída <strong>concluídas</strong> para comparar.
          </p>
          <p className="mt-1 text-xs text-slate-500">Vistorias concluídas deste contrato: {vistorias.length}.</p>
        </div>
      )}

      {contratoId && carregado && resultado.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">
              {resultado.length} cômodo(s) comparado(s) ·{' '}
              <span className={piorados > 0 ? 'font-semibold text-red-600' : 'text-emerald-700'}>
                {piorados} item(ns) piorou(aram)
              </span>
            </p>
          </div>
          <div className="mt-4 space-y-4">
            {resultado.map((comodo) => (
              <section key={comodo.chave} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-brand-700">{comodo.nome}</h2>
                  {comodo.piorou && <span className="badge bg-red-100 text-red-700">Atenção</span>}
                </div>
                <div className="mt-3 space-y-2">
                  {comodo.itens.map((item, indice) => (
                    <LinhaItem key={`${item.nome}-${indice}`} item={item} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      {contratos.length === 0 && (
        <p className="mt-6 text-sm text-slate-500">
          Cadastre um contrato e realize as vistorias para usar o comparativo.
        </p>
      )}

      <p className="mt-8 text-xs text-slate-400">
        Datas: {vistorias.map((v) => `${v.tipo} ${fmtData(v.data)}`).join(' · ') || '—'}
        {' · '}
        <Link className="underline" to="/">Voltar ao início</Link>
      </p>
    </div>
  )
}
