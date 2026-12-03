import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Pause, Plus, Trash2 } from 'lucide-react'
import RoomChecklist from '../components/RoomChecklist'
import SignaturePad from '../components/SignaturePad'
import { TIPOS_COMODO, criarItensParaComodo } from '../db/templates'
import {
  excluir,
  excluirComodo,
  getConfig,
  newId,
  salvar,
  setConfig,
  agora,
  buscarTodos,
} from '../db/repository'
import { fmtData, hojeISO, paraInputDate } from '../utils/format'
import { pausarVistoria } from '../services/vistoria'
import type {
  Assinatura,
  Comodo,
  Contrato,
  Foto,
  Imobiliaria,
  Imovel,
  ItemComodo,
  Locador,
  Locatario,
  PapelAssinatura,
  TipoComodo,
  TipoVistoria,
  Vistoria,
} from '../types'

const ETAPAS = ['Contrato', 'Participantes', 'Cômodos', 'Observações', 'Assinaturas', 'Revisão']

const PAPEIS: { value: PapelAssinatura; label: string }[] = [
  { value: 'inspetor', label: 'Inspetor' },
  { value: 'locador', label: 'Locador' },
  { value: 'locatario', label: 'Locatário' },
  { value: 'imobiliaria', label: 'Imobiliária' },
]

export default function WizardVistoria() {
  const navigate = useNavigate()
  const { id: vistoriaExistenteId } = useParams()
  const [etapa, setEtapa] = useState(0)
  const [erro, setErro] = useState('')
  const [vistoriaId, setVistoriaId] = useState<string | null>(null)
  const [contratoId, setContratoId] = useState('')
  const [tipo, setTipo] = useState<TipoVistoria>('entrada')
  const [data, setData] = useState(hojeISO())
  const [inspetor, setInspetor] = useState('')
  const [obsGerais, setObsGerais] = useState('')
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [imoveis, setImoveis] = useState<Imovel[]>([])
  const [locadores, setLocadores] = useState<Locador[]>([])
  const [locatarios, setLocatarios] = useState<Locatario[]>([])
  const [imobiliarias, setImobiliarias] = useState<Imobiliaria[]>([])
  const [comodos, setComodos] = useState<Comodo[]>([])
  const [itens, setItens] = useState<ItemComodo[]>([])
  const [fotos, setFotos] = useState<Foto[]>([])
  const [assinaturas, setAssinaturas] = useState<Assinatura[]>([])
  const [comodoExpandido, setComodoExpandido] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(Boolean(vistoriaExistenteId))

  useEffect(() => {
    void (async () => {
      const [
        cs,
        ims,
        locs,
        locs2,
        imobs,
        inspetorPadrao,
        vss,
        cms,
        its,
        fts,
        ass,
      ] = await Promise.all([
        buscarTodos<Contrato>('contratos'),
        buscarTodos<Imovel>('imoveis'),
        buscarTodos<Locador>('locadores'),
        buscarTodos<Locatario>('locatarios'),
        buscarTodos<Imobiliaria>('imobiliarias'),
        getConfig('inspetorPadrao', ''),
        vistoriaExistenteId ? buscarTodos<Vistoria>('vistorias') : Promise.resolve([] as Vistoria[]),
        vistoriaExistenteId ? buscarTodos<Comodo>('comodos') : Promise.resolve([] as Comodo[]),
        vistoriaExistenteId ? buscarTodos<ItemComodo>('itensComodo') : Promise.resolve([] as ItemComodo[]),
        vistoriaExistenteId ? buscarTodos<Foto>('fotos') : Promise.resolve([] as Foto[]),
        vistoriaExistenteId ? buscarTodos<Assinatura>('assinaturas') : Promise.resolve([] as Assinatura[]),
      ])

      setContratos(cs)
      setImoveis(ims)
      setLocadores(locs)
      setLocatarios(locs2)
      setImobiliarias(imobs)

      const existente = vss.find((item) => item.id === vistoriaExistenteId)
      if (existente) {
        setVistoriaId(existente.id)
        setContratoId(existente.contratoId)
        setTipo(existente.tipo)
        setData(paraInputDate(existente.data) || hojeISO())
        setInspetor(existente.inspetor || inspetorPadrao)
        setObsGerais(existente.observacoesGerais ?? '')
        setEtapa(Math.min(Math.max(existente.etapaAtual ?? 0, 0), ETAPAS.length - 1))
        const comodosSalvos = cms
          .filter((item) => item.vistoriaId === existente.id)
          .sort((a, b) => a.ordem - b.ordem)
        const idsComodos = new Set(comodosSalvos.map((item) => item.id))
        const itensSalvos = its.filter((item) => idsComodos.has(item.comodoId))
        const idsItens = new Set(itensSalvos.map((item) => item.id))
        setComodos(comodosSalvos)
        setItens(itensSalvos)
        setFotos(fts.filter((item) => idsComodos.has(item.targetId) || idsItens.has(item.targetId)))
        setAssinaturas(ass.filter((item) => item.vistoriaId === existente.id))
      } else {
        setInspetor(inspetorPadrao)
      }
      setCarregando(false)
    })()
  }, [vistoriaExistenteId])

  const contrato = contratos.find((item) => item.id === contratoId)
  const imovel = contrato ? imoveis.find((item) => item.id === contrato.imovelId) : undefined
  const locador = contrato ? locadores.find((item) => item.id === contrato.locadorId) : undefined
  const locatario = contrato ? locatarios.find((item) => item.id === contrato.locatarioId) : undefined
  const imobiliaria = contrato ? imobiliarias.find((item) => item.id === contrato.imobiliariaId) : undefined

  async function prepararVistoria(): Promise<boolean> {
    if (!contratoId) {
      setErro('Selecione um contrato para continuar.')
      return false
    }
    setErro('')
    try {
      const atual = vistoriaId
        ? (await buscarTodos<Vistoria>('vistorias')).find((item) => item.id === vistoriaId)
        : undefined
      const entidade: Vistoria = {
        id: vistoriaId ?? newId(),
        contratoId,
        tipo,
        data: data ? new Date(`${data}T12:00:00`).toISOString() : agora(),
        inspetor,
        status: 'rascunho',
        observacoesGerais: obsGerais,
        etapaAtual: 0,
        createdAt: atual?.createdAt ?? '',
        updatedAt: '',
      }
      const salva = await salvar('vistorias', entidade)
      setVistoriaId(salva.id)
      return true
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a vistoria.')
      return false
    }
  }

  async function atualizarVistoria(patch: Partial<Vistoria>): Promise<void> {
    if (!vistoriaId) return
    const vistorias = await buscarTodos<Vistoria>('vistorias')
    const atual = vistorias.find((item) => item.id === vistoriaId)
    if (atual) await salvar('vistorias', { ...atual, ...patch })
  }

  async function avancar() {
    const proxima = Math.min(etapa + 1, ETAPAS.length - 1)
    if (etapa === 0) {
      if (!(await prepararVistoria())) return
    } else {
      const patch: Partial<Vistoria> = { etapaAtual: proxima }
      if (etapa === 1) patch.inspetor = inspetor
      if (etapa === 3) patch.observacoesGerais = obsGerais
      await atualizarVistoria(patch)
    }
    setEtapa(proxima)
  }

  async function adicionarComodo(tipoComodo: TipoComodo) {
    if (!vistoriaId) return
    const timestamp = agora()
    const comodo: Comodo = {
      id: newId(),
      vistoriaId,
      tipo: tipoComodo,
      nomePersonalizado: '',
      observacoes: '',
      ordem: comodos.length,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const salvo = await salvar('comodos', comodo)
    const novosItens = criarItensParaComodo(salvo.id, tipoComodo)
    for (const item of novosItens) await salvar('itensComodo', item)
    setComodos((lista) => [...lista, salvo])
    setItens((lista) => [...lista, ...novosItens])
    setComodoExpandido(salvo.id)
  }

  async function alterarComodo(id: string, patch: Partial<Comodo>) {
    setComodos((lista) => lista.map((c) => (c.id === id ? { ...c, ...patch } : c)))
    const atual = comodos.find((c) => c.id === id)
    if (atual) await salvar('comodos', { ...atual, ...patch })
  }

  async function alterarItem(id: string, patch: Partial<ItemComodo>) {
    setItens((lista) => lista.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    const atual = itens.find((item) => item.id === id)
    if (atual) await salvar('itensComodo', { ...atual, ...patch })
  }

  async function removerComodo(id: string) {
    await excluirComodo(id)
    setComodos((lista) => lista.filter((c) => c.id !== id))
    setItens((lista) => lista.filter((item) => item.comodoId !== id))
    setFotos((lista) =>
      lista.filter((foto) => foto.targetId !== id && !itens.some((item) => item.comodoId === id && item.id === foto.targetId)),
    )
  }

  function adicionarFoto(foto: Foto) {
    setFotos((lista) => [...lista, foto])
  }

  async function removerFoto(id: string) {
    await excluir('fotos', id)
    setFotos((lista) => lista.filter((foto) => foto.id !== id))
  }

  async function alterarLegenda(foto: Foto, legenda: string) {
    setFotos((lista) => lista.map((item) => (item.id === foto.id ? { ...item, legenda } : item)))
    await salvar('fotos', { ...foto, legenda })
  }

  async function adicionarAssinatura(papel: PapelAssinatura, blob: Blob) {
    if (!vistoriaId) return
    const timestamp = agora()
    const assinatura: Assinatura = {
      id: newId(),
      vistoriaId,
      signatario: papel === 'inspetor' ? inspetor : papel === 'locador' ? (locador?.nome ?? '') : papel === 'locatario' ? (locatario?.nome ?? '') : (imobiliaria?.nome ?? ''),
      papel,
      blob,
      dataHora: timestamp,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const salva = await salvar('assinaturas', assinatura)
    setAssinaturas((lista) => [...lista.filter((item) => item.papel !== papel), salva])
  }

  async function removerAssinatura(id: string) {
    await excluir('assinaturas', id)
    setAssinaturas((lista) => lista.filter((item) => item.id !== id))
  }

  async function concluir() {
    if (!vistoriaId) return
    await atualizarVistoria({
      status: 'concluida',
      inspetor,
      observacoesGerais: obsGerais,
      etapaAtual: ETAPAS.length - 1,
    })
    const contador = Number(await getConfig('vistoriasDesdeBackup', '0')) || 0
    await setConfig('vistoriasDesdeBackup', String(contador + 1))
    navigate(`/vistoria/${vistoriaId}`)
  }

  async function pausar() {
    if (!vistoriaId) return
    try {
      await pausarVistoria(vistoriaId, {
        inspetor,
        observacoesGerais: obsGerais,
        etapaAtual: etapa,
      })
      navigate('/')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível pausar a vistoria.')
    }
  }

  async function voltar() {
    if (etapa === 0) {
      navigate('/')
      return
    }
    const anterior = etapa - 1
    await atualizarVistoria({ etapaAtual: anterior })
    setEtapa(anterior)
  }

  useEffect(() => {
    if (!comodoExpandido) return
    document.getElementById(`comodo-${comodoExpandido}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }, [comodoExpandido])

  if (carregando) {
    return <div className="card p-8 text-center text-sm text-slate-500">Carregando vistoria...</div>
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {vistoriaExistenteId ? 'Editar vistoria' : 'Nova vistoria'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Etapa {etapa + 1} de {ETAPAS.length} — {ETAPAS[etapa]}</p>
        </div>
        {vistoriaId && (
          <div className="flex flex-wrap gap-2">
            <button className="btn-secondary text-xs" onClick={() => void pausar()}>
              <Pause size={15} /> Pausar vistoria
            </button>
            <Link to={`/vistoria/${vistoriaId}`} className="btn-secondary text-xs">
              Salvar e sair
            </Link>
          </div>
        )}
      </div>

      <div className="mt-5 flex gap-1.5 overflow-x-auto pb-1">
        {ETAPAS.map((nome, indice) => (
          <div
            key={nome}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
              indice === etapa
                ? 'bg-brand-600 text-white'
                : indice < etapa
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-500'
            }`}
          >
            {indice < etapa ? <Check size={12} className="mr-1 inline" /> : null}
            {nome}
          </div>
        ))}
      </div>

      {erro && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}

      <section className="card mt-6 p-5">
        {etapa === 0 && (
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="contrato">Contrato de locação</label>
              <select id="contrato" className="input" value={contratoId} onChange={(e) => setContratoId(e.target.value)}>
                <option value="">Selecione um contrato</option>
                {contratos.map((item) => {
                  const endereco = imoveis.find((im) => im.id === item.imovelId)?.endereco ?? ''
                  return (
                    <option key={item.id} value={item.id}>
                      {item.numero} — {endereco}
                    </option>
                  )
                })}
              </select>
              {contratos.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  Cadastre um contrato em <Link className="underline" to="/cadastros">Cadastros</Link> antes de continuar.
                </p>
              )}
            </div>
            <div>
              <label className="label" htmlFor="tipo">Tipo de vistoria</label>
              <select id="tipo" className="input" value={tipo} onChange={(e) => setTipo(e.target.value as TipoVistoria)}>
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="data">Data da vistoria</label>
              <input id="data" type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
          </div>
        )}

        {etapa === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Imóvel</p>
                <p className="mt-1 text-sm font-medium">{imovel?.endereco || '-'}</p>
                <p className="text-xs text-slate-500">{imovel?.cidade} / {imovel?.uf}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Período</p>
                <p className="mt-1 text-sm font-medium">{fmtData(contrato?.inicio ?? '')} a {fmtData(contrato?.fim ?? '')}</p>
                <p className="text-xs text-slate-500">Aluguel: {contrato?.valorAluguel || '-'}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Locador</p>
                <p className="mt-1 text-sm font-medium">{locador?.nome || '-'}</p>
                <p className="text-xs text-slate-500">{locador?.cpfCnpj}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Locatário</p>
                <p className="mt-1 text-sm font-medium">{locatario?.nome || '-'}</p>
                <p className="text-xs text-slate-500">{locatario?.cpf}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 sm:col-span-2">
                <p className="text-xs font-semibold uppercase text-slate-500">Imobiliária</p>
                <p className="mt-1 text-sm font-medium">{imobiliaria?.nome || '-'}</p>
                <p className="text-xs text-slate-500">{imobiliaria?.cnpj}</p>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="inspetor">Inspetor responsável</label>
              <input id="inspetor" className="input" value={inspetor} onChange={(e) => setInspetor(e.target.value)} />
            </div>
            <p className="text-xs text-slate-500">
              Para corrigir dados das partes, use <Link className="underline" to="/cadastros">Cadastros</Link>.
            </p>
          </div>
        )}

        {etapa === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="tipoComodo"
                className="input max-w-[220px]"
                defaultValue=""
              >
                <option value="" disabled>Tipo de cômodo</option>
                {TIPOS_COMODO.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const select = document.getElementById('tipoComodo') as HTMLSelectElement | null
                  const valor = select?.value as TipoComodo | undefined
                  if (valor) void adicionarComodo(valor)
                }}
              >
                <Plus size={16} /> Adicionar cômodo
              </button>
            </div>
            {comodos.length === 0 && (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                Adicione os cômodos do imóvel. Cada cômodo recebe um checklist padrão que você pode ajustar.
              </p>
            )}
            {comodos.map((comodo) => (
              <RoomChecklist
                key={comodo.id}
                comodo={comodo}
                itens={itens.filter((item) => item.comodoId === comodo.id)}
                fotos={fotos}
                expandido={comodoExpandido === comodo.id}
                onToggle={() =>
                  setComodoExpandido((atual) => (atual === comodo.id ? null : comodo.id))
                }
                onComodoChange={(patch) => void alterarComodo(comodo.id, patch)}
                onItemChange={(itemId, patch) => void alterarItem(itemId, patch)}
                onRemoverComodo={() => void removerComodo(comodo.id)}
                onFotoAdicionada={adicionarFoto}
                onFotoRemovida={(fotoId) => void removerFoto(fotoId)}
                onLegendaChange={(foto, legenda) => void alterarLegenda(foto, legenda)}
              />
            ))}
          </div>
        )}

        {etapa === 3 && (
          <div>
            <label className="label" htmlFor="obsGerais">Observações gerais</label>
            <textarea
              id="obsGerais"
              className="input min-h-[180px] resize-y"
              placeholder="Registre observações que não se enquadram em um cômodo específico..."
              value={obsGerais}
              onChange={(e) => setObsGerais(e.target.value)}
              onBlur={() => {
                if (!vistoriaId) return
                void (async () => {
                  const vistorias = await buscarTodos<Vistoria>('vistorias')
                  const atual = vistorias.find((item) => item.id === vistoriaId)
                  if (atual) await salvar('vistorias', { ...atual, observacoesGerais: obsGerais })
                })()
              }}
            />
          </div>
        )}

        {etapa === 4 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Desenhe a assinatura de cada participante. Você pode pular quem não estiver presente.
            </p>
            {PAPEIS.map((papel) => {
              const existente = assinaturas.find((item) => item.papel === papel.value)
              return (
                <div key={papel.value}>
                  <SignaturePad
                    rotulo={`Assinatura — ${papel.label}`}
                    onSalvar={(blob) => void adicionarAssinatura(papel.value, blob)}
                  />
                  {existente && (
                    <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">
                      <span>Assinatura de {papel.label} registrada.</span>
                      <button className="flex items-center gap-1 underline" onClick={() => void removerAssinatura(existente.id)}>
                        <Trash2 size={12} /> Remover
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {etapa === 5 && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Contrato</p>
                <p className="font-medium">{contrato?.numero || '-'}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Imóvel</p>
                <p className="font-medium">{imovel?.endereco || '-'}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Cômodos</p>
                <p className="font-medium">{comodos.length}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Itens / fotos / assinaturas</p>
                <p className="font-medium">{itens.length} / {fotos.length} / {assinaturas.length}</p>
              </div>
            </div>
            {obsGerais && (
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-500">Observações gerais</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{obsGerais}</p>
              </div>
            )}
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Ao concluir, lembre-se de exportar um backup no Início para levar os dados ao desktop.
            </div>
          </div>
        )}
      </section>

      <div className="mt-6 flex items-center justify-between gap-3">
        <button className="btn-secondary" onClick={() => void voltar()}>
          <ArrowLeft size={16} /> Voltar
        </button>
        {etapa < ETAPAS.length - 1 ? (
          <button className="btn-primary" onClick={() => void avancar()}>
            Próximo <ArrowRight size={16} />
          </button>
        ) : (
          <button className="btn-primary" onClick={() => void concluir()}>
            <Check size={16} /> Concluir vistoria
          </button>
        )}
      </div>
    </div>
  )
}
