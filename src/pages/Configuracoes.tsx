import { useEffect, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { db } from '../db/schema'
import { buscarTodos, getConfig, setConfig } from '../db/repository'
import { baixarBlob, verificarQuota } from '../services/image'
import { gerarBackup } from '../services/exportImport'
import { fmtDataHora } from '../utils/format'
import type { Vistoria } from '../types'

export default function Configuracoes() {
  const [inspetor, setInspetor] = useState('')
  const [frequencia, setFrequencia] = useState('5')
  const [ultimoBackup, setUltimoBackup] = useState('')
  const [quota, setQuota] = useState('')
  const [totalVistorias, setTotalVistorias] = useState(0)
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    void (async () => {
      const [i, f, u, vistorias] = await Promise.all([
        getConfig('inspetorPadrao', ''),
        getConfig('backupAposNVistorias', '5'),
        getConfig('ultimoBackup', ''),
        buscarTodos<Vistoria>('vistorias'),
      ])
      setInspetor(i)
      setFrequencia(f)
      setUltimoBackup(u)
      setTotalVistorias(vistorias.length)
      const status = await verificarQuota()
      setQuota(status.mensagem)
    })()
  }, [])

  async function salvar() {
    await setConfig('inspetorPadrao', inspetor)
    await setConfig('backupAposNVistorias', frequencia)
    setMensagem('Configurações salvas.')
  }

  async function exportar() {
    const { blob, nomeArquivo } = await gerarBackup()
    baixarBlob(blob, nomeArquivo)
    await setConfig('ultimoBackup', new Date().toISOString())
    await setConfig('vistoriasDesdeBackup', '0')
    setUltimoBackup(new Date().toISOString())
    setMensagem(`Backup gerado: ${nomeArquivo}`)
  }

  async function limpar() {
    if (!window.confirm('ATENÇÃO: isso apaga TODOS os dados deste dispositivo. Continuar?')) return
    await db.delete()
    window.location.href = '/'
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Ajustes</h1>
      <p className="mt-1 text-sm text-slate-500">Preferências deste dispositivo e gerenciamento de dados.</p>

      <section className="card mt-6 space-y-4 p-5">
        <div>
          <label className="label" htmlFor="inspetorPadrao">Inspetor padrão</label>
          <input
            id="inspetorPadrao"
            className="input max-w-md"
            value={inspetor}
            onChange={(e) => setInspetor(e.target.value)}
            placeholder="Nome usado nas novas vistorias"
          />
        </div>
        <div>
          <label className="label" htmlFor="frequencia">Avisar backup a cada quantas vistorias?</label>
          <input
            id="frequencia"
            type="number"
            min={1}
            className="input max-w-[160px]"
            value={frequencia}
            onChange={(e) => setFrequencia(e.target.value)}
          />
        </div>
        <button className="btn-primary" onClick={() => void salvar()}>Salvar preferências</button>
      </section>

      <section className="card mt-4 p-5">
        <h2 className="text-sm font-semibold text-slate-800">Armazenamento e backup</h2>
        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <p>Vistorias neste dispositivo: <strong>{totalVistorias}</strong></p>
          <p>Último backup: <strong>{ultimoBackup ? fmtDataHora(ultimoBackup) : 'nunca'}</strong></p>
          <p className="text-xs text-slate-500">{quota}</p>
        </div>
        <button className="btn-secondary mt-4" onClick={() => void exportar()}>
          <Download size={16} /> Exportar backup agora
        </button>
      </section>

      <section className="card mt-4 border-red-200 p-5">
        <h2 className="text-sm font-semibold text-red-700">Zona de risco</h2>
        <p className="mt-2 text-xs text-slate-600">
          Apaga o banco local inteiro. Exporte um backup antes de continuar.
        </p>
        <button className="btn-danger mt-3" onClick={() => void limpar()}>
          <Trash2 size={16} /> Apagar todos os dados
        </button>
      </section>

      {mensagem && <p className="mt-4 text-sm text-emerald-700">{mensagem}</p>}
    </div>
  )
}
