export interface BaseEntity {
  id: string
  createdAt: string
  updatedAt: string
}

export type TipoVistoria = 'entrada' | 'saida'
export type StatusVistoria = 'rascunho' | 'concluida'
export type EstadoItem = 'bom' | 'regular' | 'danificado'
export type TipoComodo =
  | 'sala'
  | 'cozinha'
  | 'quarto'
  | 'banheiro'
  | 'varanda'
  | 'garagem'
  | 'area_servico'
  | 'outro'
export type PapelAssinatura = 'inspetor' | 'locador' | 'locatario' | 'imobiliaria'
export type TargetFoto = 'comodo' | 'item'

export interface Imobiliaria extends BaseEntity {
  nome: string
  cnpj: string
  endereco: string
  telefone: string
  email: string
  logo?: Blob
}

export interface Imovel extends BaseEntity {
  endereco: string
  complemento: string
  cidade: string
  uf: string
  cep: string
  tipo: string
  area: string
  caracteristicas: string
}

export interface Locador extends BaseEntity {
  nome: string
  cpfCnpj: string
  telefone: string
  email: string
  endereco: string
}

export interface Locatario extends BaseEntity {
  nome: string
  cpf: string
  telefone: string
  email: string
  endereco: string
}

export interface Contrato extends BaseEntity {
  numero: string
  imovelId: string
  locadorId: string
  locatarioId: string
  imobiliariaId: string
  inicio: string
  fim: string
  valorAluguel: string
  observacoes: string
}

export interface Vistoria extends BaseEntity {
  tipo: TipoVistoria
  contratoId: string
  data: string
  inspetor: string
  status: StatusVistoria
  observacoesGerais: string
}

export interface Comodo extends BaseEntity {
  vistoriaId: string
  tipo: TipoComodo
  nomePersonalizado: string
  observacoes: string
  ordem: number
}

export interface ItemComodo extends BaseEntity {
  comodoId: string
  nome: string
  estado: EstadoItem
  descricao: string
  ordem: number
}

export interface Foto extends BaseEntity {
  targetType: TargetFoto
  targetId: string
  blob: Blob
  legenda: string
  dataHora: string
  latitude?: number
  longitude?: number
  ordem: number
}

export interface Assinatura extends BaseEntity {
  vistoriaId: string
  signatario: string
  papel: PapelAssinatura
  blob: Blob
  dataHora: string
}

export interface Configuracao {
  chave: string
  valor: string
}

export interface ExportData {
  imobiliarias: Imobiliaria[]
  imoveis: Imovel[]
  locadores: Locador[]
  locatarios: Locatario[]
  contratos: Contrato[]
  vistorias: Vistoria[]
  comodos: Comodo[]
  itensComodo: ItemComodo[]
  fotos: Foto[]
  assinaturas: Assinatura[]
  config: Configuracao[]
}

export const TABELAS = [
  'imobiliarias',
  'imoveis',
  'locadores',
  'locatarios',
  'contratos',
  'vistorias',
  'comodos',
  'itensComodo',
  'fotos',
  'assinaturas',
  'config',
] as const

export type NomeTabela = (typeof TABELAS)[number]
