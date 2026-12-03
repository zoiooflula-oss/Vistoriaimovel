import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ClipboardPlus,
  Download,
  FileDown,
  Filter,
  Trash2,
  Upload,
} from 'lucide-react'
import { db } from '../db/schema'
import { buscarTodos, excluirVistoria, getConfig, setConfig } from '../db/repository'
import { baixarBlob } from '../services/image'
import { gerarBackup, importarBackup, type ResultadoImportacao } from '../services/exportImport'
import { retomarVistoria } from '../services/vistoria'
import { fmtData } from '../utils/format'
import type { Contrato, Imovel, Vistoria } from '../types'

interface Linha {
  vistoria: Vistoria
  contrato?: Contrato
  imovel?: Imovel
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [busca, setBusca] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [processando, setProcessando] = useState(false)
  const [arquivoImportacao, setArquivoImportacao] = useState<File | null>(null)
  const [desdeBackup, setDesdeBackup] = useState(0)
  const [frequenciaBackup, setFrequenciaBackup] = useState(5)
  const inputImportRef = useRef<HTMLInputElement>(null)

  async function carregar() {
    const [vistorias, contratos, imoveis, contador, frequencia] = await Promise.all([
      buscarTodos<Vistoria>('vistorias'),
      buscarTodos<Contrato>('contratos'),
      buscarTodos<Imovel>('imoveis'),
      getConfig('vistoriasDesdeBackup', '0'),
      getConfig('backupAposNVistorias', '5'),
    ])
    setLinhas(
      vistorias
        .map((vistoria) => ({
          vistoria,
          contrato: contratos.find((contrato) => contrato.id === vistoria.contratoId),
          imovel: undefined as Imovel | undefined,
        }))
        .map((linha) => ({
          ...linha,
          imovel: linha.contrato ? imoveis.find((imovel) => imovel.id === linha.contrato!.imovelId) : undefined,
        }))
        .sort((a, b) => b.vistoria.data.localeCompare(a.vistoria.data)),
    )
    setDesdeBackup(Number(contador) || 0)
    setFrequenciaBackup(Number(frequencia) || 5)
  }

  useEffect(() => {
    void carregar()
  }, [])

  const filtradas = useMemo(() => {
    return linhas.filter((linha) => {
      if (filtroTipo !== 'todos' && linha.vistoria.tipo !== filtroTipo) return false
      if (filtroStatus !== 'todos' && linha.vistoria.status !== filtroStatus) return false
      const termo = busca.trim().toLowerCase()
      if (!termo) return true
      const texto = [
        linha.imovel?.endereco,
        linha.contrato?.numero,
        linha.vistoria.inspetor,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return texto.includes(termo)
    })
  }, [linhas, filtroTipo, filtroStatus, busca])

  async function exportar() {
    setProcessando(true)
    setErro('')
    setMensagem('')
    try {
      const { blob, nomeArquivo } = await gerarBackup()
      baixarBlob(blob, nomeArquivo)
      await setConfig('vistoriasDesdeBackup', '0')
      await setConfig('ultimoBackup', new Date().toISOString())
      setDesdeBackup(0)
      setMensagem(`Backup gerado: ${nomeArquivo}. Guarde-o em local seguro.`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao gerar backup.')
    } finally {
      setProcessando(false)
    }
  }

  async function processarImportacao(modo: 'mesclar' | 'substituir') {
    if (!arquivoImportacao) return
    if (
      modo === 'substituir' &&
      !window.confirm('Isso apaga todos os dados atuais deste dispositivo. Continuar?')
    ) {
      return
    }
    setProcessando(true)
    setErro('')
    setMensagem('')
    try {
      const resultado: ResultadoImportacao = await importarBackup(arquivoImportacao, modo)
      setMensagem(
        `Importação concluída: ${resultado.inseridos} novos, ${resultado.atualizados} atualizados, ${resultado.ignorados} ignorados.` +
          (resultado.erros.length ? ` ${resultado.erros.length} problema(s).` : ''),
      )
      setArquivoImportacao(null)
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao importar backup.')
    } finally {
      setProcessando(false)
    }
  }

  function selecionarArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0] ?? null
    setArquivoImportacao(arquivo)
    setMensagem('')
    setErro('')
    evento.target.value = ''
  }

  async function retomar(id: string) {
    try {
      await retomarVistoria(id)
      navigate(`/vistoria/${id}/editar`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível retomar a vistoria.')
    }
  }

  async function remover(id: string) {
    if (!window.confirm('Excluir esta vistoria e todas as fotos associadas?')) return
    await excluirVistoria(id)
    await carregar()
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vistorias</h1>
          <p className="mt-1 text-sm text-slate-500">
            Registre e acompanhe vistorias de entrada e saída.
          </p>
        </div>
        <Link to="/vistoria/nova" className="btn-primary">
          <ClipboardPlus size={17} /> Nova vistoria
        </Link>
      </div>

      {desdeBackup >= frequenciaBackup && (
        <div className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Backup pendente.</strong> Você concluiu {desdeBackup} vistorias desde o último
          backup. Exporte um arquivo para não perder os dados.
        </div>
      )}

      <section className="card mt-6 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Download size={18} className="text-slate-500" />
          <button className="btn-secondary" onClick={() => void exportar()} disabled={processando}>
            <FileDown size={16} /> Exportar backup (.zip)
          </button>
          <button className="btn-secondary" onClick={() => inputImportRef.current?.click()} disabled={processando}>
            <Upload size={16} /> Importar backup
          </button>
          <input
            ref={inputImportRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={selecionarArquivo}
          />
        </div>
        {arquivoImportacao && (
          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
            <p className="text-slate-600">
              Arquivo selecionado: <strong>{arquivoImportacao.name}</strong>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => void processarImportacao('mesclar')} disabled={processando}>
                Mesclar com dados atuais
              </button>
              <button className="btn-danger" onClick={() => void processarImportacao('substituir')} disabled={processando}>
                Substituir tudo
              </button>
              <button className="btn-secondary" onClick={() => setArquivoImportacao(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {mensagem && <p className="mt-3 text-sm text-emerald-700">{mensagem}</p>}
        {erro && <p className="mt-3 text-sm text-red-600">{erro}</p>}
      </section>

      <section className="card mt-6 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Filter size={18} className="text-slate-500" />
          <input
            className="input max-w-xs flex-1"
            placeholder="Buscar por endereço, contrato ou inspetor"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
          <select className="input max-w-[160px]" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
            <option value="todos">Entrada e saída</option>
            <option value="entrada">Entrada</option>
            <option value="saida">Saída</option>
          </select>
          <select className="input max-w-[160px]" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
            <option value="todos">Todos os status</option>
            <option value="rascunho">Rascunho</option>
            <option value="paralisada">Paralisada</option>
            <option value="concluida">Concluída</option>
          </select>
        </div>
      </section>

      <div className="mt-6 space-y-3">
        {filtradas.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500">
            Nenhuma vistoria encontrada. Comece criando uma nova vistoria.
          </div>
        )}
        {filtradas.map(({ vistoria, contrato, imovel }) => (
          <div key={vistoria.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/vistoria/${vistoria.id}`} className="font-semibold text-brand-700 hover:underline">
                  {imovel?.endereco || 'Imóvel sem endereço'}
                </Link>
                <span className={`badge ${vistoria.tipo === 'entrada' ? 'bg-emerald-100 text-emerald-700' : 'bg-violet-100 text-violet-700'}`}>
                  {vistoria.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                </span>
                <span className={`badge ${
                  vistoria.status === 'concluida'
                    ? 'bg-brand-100 text-brand-700'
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
              <p className="mt-1 text-xs text-slate-500">
                Contrato {contrato?.numero || '-'} · {fmtData(vistoria.data)} · {vistoria.inspetor || 'Sem inspetor'}
              </p>
            </div>
            <div className="flex gap-2">
              {vistoria.status === 'paralisada' && (
                <button
                  className="btn-primary !px-3 !py-1.5 text-xs"
                  onClick={() => void retomar(vistoria.id)}
                >
                  Retomar
                </button>
              )}
              {vistoria.status === 'rascunho' && (
                <Link className="btn-secondary !px-3 !py-1.5 text-xs" to={`/vistoria/${vistoria.id}/editar`}>
                  Continuar
                </Link>
              )}
              <Link className="btn-secondary !px-3 !py-1.5 text-xs" to={`/vistoria/${vistoria.id}`}>Abrir</Link>
              <button className="btn-secondary !px-2 !py-1.5 text-xs text-red-600" onClick={() => void remover(vistoria.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-8 text-center text-xs text-slate-400">
        {linhas.length} vistoria(s) neste dispositivo · {db.name}
      </p>
    </div>
  )
}
