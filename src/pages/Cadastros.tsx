import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import GenericForm, { type CampoForm } from '../components/GenericForm'
import { buscarTodos, excluir, excluirContrato, newId, salvar } from '../db/repository'
import { fmtData } from '../utils/format'
import type {
  BaseEntity,
  Contrato,
  Imobiliaria,
  Imovel,
  Locador,
  Locatario,
  NomeTabela,
} from '../types'

type Aba = 'imobiliarias' | 'imoveis' | 'locadores' | 'locatarios' | 'contratos'

const ABAS: { id: Aba; label: string }[] = [
  { id: 'imobiliarias', label: 'Imobiliárias' },
  { id: 'imoveis', label: 'Imóveis' },
  { id: 'locadores', label: 'Locadores' },
  { id: 'locatarios', label: 'Locatários' },
  { id: 'contratos', label: 'Contratos' },
]

const CAMPOS_BASE: Record<Exclude<Aba, 'contratos'>, CampoForm[]> = {
  imobiliarias: [
    { nome: 'nome', label: 'Nome da imobiliária', obrigatorio: true },
    { nome: 'cnpj', label: 'CNPJ' },
    { nome: 'telefone', label: 'Telefone' },
    { nome: 'email', label: 'E-mail' },
    { nome: 'endereco', label: 'Endereço', tipo: 'textarea' },
  ],
  imoveis: [
    { nome: 'endereco', label: 'Endereço', obrigatorio: true },
    { nome: 'complemento', label: 'Complemento' },
    { nome: 'cidade', label: 'Cidade' },
    { nome: 'uf', label: 'UF' },
    { nome: 'cep', label: 'CEP' },
    { nome: 'tipo', label: 'Tipo (apto, casa...)' },
    { nome: 'area', label: 'Área (m²)' },
    { nome: 'caracteristicas', label: 'Características', tipo: 'textarea' },
  ],
  locadores: [
    { nome: 'nome', label: 'Nome do locador', obrigatorio: true },
    { nome: 'cpfCnpj', label: 'CPF/CNPJ' },
    { nome: 'telefone', label: 'Telefone' },
    { nome: 'email', label: 'E-mail' },
    { nome: 'endereco', label: 'Endereço', tipo: 'textarea' },
  ],
  locatarios: [
    { nome: 'nome', label: 'Nome do locatário', obrigatorio: true },
    { nome: 'cpf', label: 'CPF' },
    { nome: 'telefone', label: 'Telefone' },
    { nome: 'email', label: 'E-mail' },
    { nome: 'endereco', label: 'Endereço', tipo: 'textarea' },
  ],
}

interface Edicao {
  aba: Aba
  dados: Record<string, string>
}

type Entidade = Imobiliaria | Imovel | Locador | Locatario | Contrato

function dadosParaForm(entidade: Entidade | undefined): Record<string, string> {
  if (!entidade) return {}
  const resultado: Record<string, string> = {}
  for (const [chave, valor] of Object.entries(entidade)) {
    if (typeof valor === 'string') resultado[chave] = valor
  }
  return resultado
}

function titulo(item: Entidade, aba: Aba): string {
  switch (aba) {
    case 'imobiliarias':
      return (item as Imobiliaria).nome
    case 'imoveis':
      return (item as Imovel).endereco
    case 'locadores':
    case 'locatarios':
      return (item as Locador).nome
    case 'contratos': {
      const contrato = item as Contrato
      return `Contrato ${contrato.numero}`
    }
  }
}

function subtitulo(item: Entidade, aba: Aba): string {
  switch (aba) {
    case 'imobiliarias':
      return (item as Imobiliaria).cnpj || 'Sem CNPJ'
    case 'imoveis':
      return `${(item as Imovel).cidade || '-'} / ${(item as Imovel).uf || '-'}`
    case 'locadores':
      return (item as Locador).cpfCnpj || 'Sem documento'
    case 'locatarios':
      return (item as Locatario).cpf || 'Sem CPF'
    case 'contratos': {
      const contrato = item as Contrato
      return `${fmtData(contrato.inicio)} a ${fmtData(contrato.fim)}`
    }
  }
}

export default function Cadastros() {
  const [aba, setAba] = useState<Aba>('contratos')
  const [itens, setItens] = useState<Record<Aba, Entidade[]>>({
    imobiliarias: [],
    imoveis: [],
    locadores: [],
    locatarios: [],
    contratos: [],
  })
  const [editando, setEditando] = useState<Edicao | null>(null)

  async function carregar() {
    const [imobiliarias, imoveis, locadores, locatarios, contratos] = await Promise.all([
      buscarTodos<Imobiliaria>('imobiliarias'),
      buscarTodos<Imovel>('imoveis'),
      buscarTodos<Locador>('locadores'),
      buscarTodos<Locatario>('locatarios'),
      buscarTodos<Contrato>('contratos'),
    ])
    setItens({ imobiliarias, imoveis, locadores, locatarios, contratos })
  }

  useEffect(() => {
    void carregar()
  }, [])

  const camposContrato = useMemo<CampoForm[]>(
    () => [
      { nome: 'numero', label: 'Número do contrato', obrigatorio: true },
      {
        nome: 'imovelId',
        label: 'Imóvel',
        tipo: 'select',
        obrigatorio: true,
        opcoes: itens.imoveis.map((item) => ({ value: item.id, label: (item as Imovel).endereco })),
      },
      {
        nome: 'locadorId',
        label: 'Locador',
        tipo: 'select',
        obrigatorio: true,
        opcoes: itens.locadores.map((item) => ({ value: item.id, label: (item as Locador).nome })),
      },
      {
        nome: 'locatarioId',
        label: 'Locatário',
        tipo: 'select',
        obrigatorio: true,
        opcoes: itens.locatarios.map((item) => ({ value: item.id, label: (item as Locatario).nome })),
      },
      {
        nome: 'imobiliariaId',
        label: 'Imobiliária',
        tipo: 'select',
        opcoes: itens.imobiliarias.map((item) => ({ value: item.id, label: (item as Imobiliaria).nome })),
      },
      { nome: 'inicio', label: 'Início da locação', tipo: 'date', obrigatorio: true },
      { nome: 'fim', label: 'Fim da locação', tipo: 'date', obrigatorio: true },
      { nome: 'valorAluguel', label: 'Valor do aluguel' },
      { nome: 'observacoes', label: 'Observações', tipo: 'textarea' },
    ],
    [itens],
  )

  const campos = aba === 'contratos' ? camposContrato : CAMPOS_BASE[aba]

  async function salvarForm(valores: Record<string, string>) {
    const atual = editando?.dados as (Entidade & BaseEntity) | undefined
    const entidade = {
      ...valores,
      id: atual?.id ?? newId(),
      createdAt: atual?.createdAt ?? '',
      updatedAt: '',
    }
    await salvar(aba as NomeTabela, entidade)
    setEditando(null)
    await carregar()
  }

  async function remover(item: Entidade) {
    const entidade = item as Entidade & BaseEntity
    if (!window.confirm(`Excluir "${titulo(item, aba)}"?`)) return
    if (aba === 'contratos') await excluirContrato(entidade.id)
    else await excluir(aba as NomeTabela, entidade.id)
    await carregar()
  }

  const lista = itens[aba]

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Cadastros</h1>
          <p className="mt-1 text-sm text-slate-500">Cadastre as partes e os imóveis usados nas vistorias.</p>
        </div>
        <button className="btn-primary" onClick={() => setEditando({ aba, dados: {} })}>
          <Plus size={17} /> Novo
        </button>
      </div>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {ABAS.map((item) => (
          <button
            key={item.id}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              aba === item.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => {
              setAba(item.id)
              setEditando(null)
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {editando && editando.aba === aba && (
        <>
          <p className="mt-5 text-sm font-semibold text-slate-700">
            {editando.dados.id ? 'Editando registro' : 'Novo registro'}
          </p>
          <GenericForm
            campos={campos}
            valores={editando.dados}
            onSalvar={salvarForm}
            onCancelar={() => setEditando(null)}
          />
        </>
      )}

      <div className="mt-5 space-y-2">
        {lista.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500">
            Nenhum registro cadastrado nesta categoria.
          </div>
        )}
        {lista.map((item) => {
          const entidade = item as Entidade & BaseEntity
          return (
            <div key={entidade.id} className="card flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-800">{titulo(item, aba)}</p>
                <p className="truncate text-xs text-slate-500">{subtitulo(item, aba)}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  className="btn-secondary !px-2 !py-1.5"
                  onClick={() => setEditando({ aba, dados: dadosParaForm(entidade) })}
                >
                  <Pencil size={14} />
                </button>
                <button className="btn-secondary !px-2 !py-1.5 text-red-600" onClick={() => void remover(item)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
