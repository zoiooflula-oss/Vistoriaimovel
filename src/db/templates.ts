import type { EstadoItem, ItemComodo, TipoComodo } from '../types'
import { agora, newId } from './repository'

export const TIPOS_COMODO: { value: TipoComodo; label: string }[] = [
  { value: 'sala', label: 'Sala' },
  { value: 'cozinha', label: 'Cozinha' },
  { value: 'quarto', label: 'Quarto' },
  { value: 'banheiro', label: 'Banheiro' },
  { value: 'varanda', label: 'Varanda' },
  { value: 'garagem', label: 'Garagem' },
  { value: 'area_servico', label: 'Área de serviço' },
  { value: 'outro', label: 'Outro' },
]

export const ITENS_PADRAO: Record<TipoComodo, string[]> = {
  sala: ['Paredes', 'Piso', 'Teto', 'Porta de entrada', 'Janelas', 'Iluminação', 'Tomadas', 'Rodapé'],
  cozinha: ['Paredes', 'Piso', 'Teto', 'Porta', 'Janelas', 'Armários', 'Bancada', 'Pia', 'Torneira', 'Instalação elétrica', 'Instalação hidráulica'],
  quarto: ['Paredes', 'Piso', 'Teto', 'Porta', 'Janelas', 'Iluminação', 'Tomadas', 'Armários embutidos'],
  banheiro: ['Paredes', 'Piso', 'Teto', 'Porta', 'Ventilação', 'Vaso sanitário', 'Lavatório', 'Chuveiro', 'Torneira', 'Instalação hidráulica'],
  varanda: ['Paredes', 'Piso', 'Guarda-corpo', 'Janelas/portão', 'Iluminação', 'Ralo/escoamento de água'],
  garagem: ['Piso', 'Paredes', 'Portão', 'Iluminação', 'Tomadas', 'Drenagem'],
  area_servico: ['Paredes', 'Piso', 'Teto', 'Porta', 'Tanque', 'Torneira', 'Ralo', 'Instalação elétrica'],
  outro: ['Paredes', 'Piso', 'Teto', 'Porta', 'Janelas', 'Iluminação'],
}

export const ESTADOS: { value: EstadoItem; label: string; cor: string }[] = [
  { value: 'bom', label: 'Bom', cor: 'bg-emerald-100 text-emerald-700' },
  { value: 'regular', label: 'Regular', cor: 'bg-amber-100 text-amber-700' },
  { value: 'danificado', label: 'Danificado', cor: 'bg-red-100 text-red-700' },
]

export const PESO_ESTADO: Record<EstadoItem, number> = {
  bom: 0,
  regular: 1,
  danificado: 2,
}

export function criarItensParaComodo(comodoId: string, tipo: TipoComodo): ItemComodo[] {
  const timestamp = agora()
  return ITENS_PADRAO[tipo].map((nome, indice) => ({
    id: newId(),
    comodoId,
    nome,
    estado: 'bom' as EstadoItem,
    descricao: '',
    ordem: indice,
    createdAt: timestamp,
    updatedAt: timestamp,
  }))
}

export function labelTipoComodo(tipo: TipoComodo): string {
  return TIPOS_COMODO.find((item) => item.value === tipo)?.label ?? tipo
}
