import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { labelTipoComodo } from '../db/templates'
import { paraJpeg } from './image'
import type {
  Assinatura,
  Comodo,
  Contrato,
  EstadoItem,
  EventoVistoria,
  Foto,
  Imobiliaria,
  Imovel,
  ItemComodo,
  Locador,
  Locatario,
  Vistoria,
} from '../types'

const LARGURA = 595.28
const ALTURA = 841.89
const MARGEM = 48

export interface DadosRelatorio {
  vistoria: Vistoria
  contrato: Contrato
  imovel: Imovel
  locador: Locador
  locatario: Locatario
  imobiliaria?: Imobiliaria
  comodos: Comodo[]
  itens: ItemComodo[]
  fotos: Foto[]
  assinaturas: Assinatura[]
  eventos: EventoVistoria[]
}

interface Contexto {
  doc: PDFDocument
  pagina: PDFPage
  y: number
  fonte: PDFFont
  negrito: PDFFont
}

interface OpcoesTexto {
  tamanho?: number
  negrito?: boolean
  cor?: ReturnType<typeof rgb>
  x?: number
}

const ROTULO_ESTADO: Record<EstadoItem, string> = {
  bom: 'Bom',
  regular: 'Regular',
  danificado: 'Danificado',
}

function quebrarTexto(texto: string, fonte: PDFFont, tamanho: number, larguraMax: number): string[] {
  const linhas: string[] = []
  for (const paragrafo of texto.split(/\r?\n/)) {
    const palavras = paragrafo.split(/\s+/).filter(Boolean)
    if (palavras.length === 0) {
      linhas.push('')
      continue
    }
    let linhaAtual = ''
    for (const palavra of palavras) {
      const candidata = linhaAtual ? `${linhaAtual} ${palavra}` : palavra
      if (fonte.widthOfTextAtSize(candidata, tamanho) <= larguraMax) {
        linhaAtual = candidata
      } else {
        if (linhaAtual) linhas.push(linhaAtual)
        linhaAtual = palavra
      }
    }
    if (linhaAtual) linhas.push(linhaAtual)
  }
  return linhas
}

function garantirEspaco(ctx: Contexto, alturaNecessaria: number): void {
  if (ctx.y - alturaNecessaria < MARGEM + 12) {
    ctx.pagina = ctx.doc.addPage([LARGURA, ALTURA])
    ctx.y = ALTURA - MARGEM
  }
}

function escreverTexto(ctx: Contexto, valor: string, opcoes: OpcoesTexto = {}): void {
  const tamanho = opcoes.tamanho ?? 10
  const fonte = opcoes.negrito ? ctx.negrito : ctx.fonte
  const cor = opcoes.cor ?? rgb(0.12, 0.14, 0.18)
  const linhas = quebrarTexto(valor, fonte, tamanho, LARGURA - 2 * MARGEM)
  for (const linha of linhas) {
    garantirEspaco(ctx, tamanho + 6)
    ctx.pagina.drawText(linha, {
      x: opcoes.x ?? MARGEM,
      y: ctx.y,
      size: tamanho,
      font: fonte,
      color: cor,
    })
    ctx.y -= tamanho + 5
  }
}

function linha(ctx: Contexto): void {
  garantirEspaco(ctx, 10)
  ctx.pagina.drawLine({
    start: { x: MARGEM, y: ctx.y + 2 },
    end: { x: LARGURA - MARGEM, y: ctx.y + 2 },
    thickness: 0.6,
    color: rgb(0.82, 0.85, 0.9),
  })
  ctx.y -= 12
}

function campo(ctx: Contexto, rotulo: string, valor: string): void {
  escreverTexto(ctx, `${rotulo}: ${valor || '-'}`, { tamanho: 10 })
}

async function desenharImagem(
  ctx: Contexto,
  doc: PDFDocument,
  blob: Blob,
  larguraMax: number,
  alturaMax: number,
): Promise<void> {
  try {
    const jpeg = await paraJpeg(blob)
    const imagem = await doc.embedJpg(new Uint8Array(await jpeg.arrayBuffer()))
    const escala = Math.min(larguraMax / imagem.width, alturaMax / imagem.height, 1)
    const largura = imagem.width * escala
    const altura = imagem.height * escala
    garantirEspaco(ctx, altura + 8)
    ctx.pagina.drawImage(imagem, {
      x: MARGEM,
      y: ctx.y - altura,
      width: largura,
      height: altura,
    })
    ctx.y -= altura + 8
  } catch {
    escreverTexto(ctx, '[foto indisponível]', {
      tamanho: 9,
      cor: rgb(0.55, 0.55, 0.55),
    })
  }
}

function paraData(valor: string): Date | null {
  if (!valor) return null
  try {
    const data = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? parseISO(valor) : new Date(valor)
    return Number.isNaN(data.getTime()) ? null : data
  } catch {
    return null
  }
}

function dataFormatada(iso: string): string {
  const data = paraData(iso)
  return data ? format(data, 'dd/MM/yyyy', { locale: ptBR }) : iso || '-'
}

function dataHoraFormatada(iso: string): string {
  const data = paraData(iso)
  return data ? format(data, 'dd/MM/yyyy HH:mm', { locale: ptBR }) : iso || '-'
}

export async function gerarPdfRelatorio(dados: DadosRelatorio): Promise<Blob> {
  const doc = await PDFDocument.create()
  const fonte = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const paginaInicial = doc.addPage([LARGURA, ALTURA])
  const ctx: Contexto = {
    doc,
    pagina: paginaInicial,
    y: ALTURA - MARGEM,
    fonte,
    negrito,
  }

  const tipo = dados.vistoria.tipo === 'entrada' ? 'ENTRADA' : 'SAÍDA'

  escreverTexto(ctx, 'RELATÓRIO DE VISTORIA', {
    tamanho: 18,
    negrito: true,
    cor: rgb(0.11, 0.23, 0.42),
  })
  escreverTexto(ctx, `Vistoria de ${tipo}`, { tamanho: 12, negrito: true })
  campo(ctx, 'Data da vistoria', dataFormatada(dados.vistoria.data))
  campo(ctx, 'Inspetor responsável', dados.vistoria.inspetor)
  campo(ctx, 'Situação', dados.vistoria.status === 'concluida' ? 'Concluída' : 'Rascunho')
  linha(ctx)

  escreverTexto(ctx, 'IMOBILIÁRIA', { tamanho: 11, negrito: true })
  campo(ctx, 'Nome', dados.imobiliaria?.nome ?? '-')
  campo(ctx, 'CNPJ', dados.imobiliaria?.cnpj ?? '-')
  campo(ctx, 'Endereço', dados.imobiliaria?.endereco ?? '-')
  campo(ctx, 'Contato', [dados.imobiliaria?.telefone, dados.imobiliaria?.email].filter(Boolean).join(' / ') || '-')
  linha(ctx)

  escreverTexto(ctx, 'IMÓVEL', { tamanho: 11, negrito: true })
  campo(ctx, 'Endereço', [dados.imovel.endereco, dados.imovel.complemento].filter(Boolean).join(', '))
  campo(ctx, 'Cidade/UF', `${dados.imovel.cidade} / ${dados.imovel.uf}`)
  campo(ctx, 'CEP', dados.imovel.cep)
  campo(ctx, 'Tipo', dados.imovel.tipo)
  campo(ctx, 'Área', dados.imovel.area)
  if (dados.imovel.caracteristicas) campo(ctx, 'Características', dados.imovel.caracteristicas)
  linha(ctx)

  escreverTexto(ctx, 'LOCAÇÃO', { tamanho: 11, negrito: true })
  campo(ctx, 'Contrato nº', dados.contrato.numero)
  campo(ctx, 'Período', `${dataFormatada(dados.contrato.inicio)} a ${dataFormatada(dados.contrato.fim)}`)
  campo(ctx, 'Valor do aluguel', dados.contrato.valorAluguel)
  linha(ctx)

  escreverTexto(ctx, 'LOCADOR', { tamanho: 11, negrito: true })
  campo(ctx, 'Nome', dados.locador.nome)
  campo(ctx, 'CPF/CNPJ', dados.locador.cpfCnpj)
  campo(ctx, 'Contato', [dados.locador.telefone, dados.locador.email].filter(Boolean).join(' / ') || '-')
  campo(ctx, 'Endereço', dados.locador.endereco)
  linha(ctx)

  escreverTexto(ctx, 'LOCATÁRIO', { tamanho: 11, negrito: true })
  campo(ctx, 'Nome', dados.locatario.nome)
  campo(ctx, 'CPF', dados.locatario.cpf)
  campo(ctx, 'Contato', [dados.locatario.telefone, dados.locatario.email].filter(Boolean).join(' / ') || '-')
  campo(ctx, 'Endereço', dados.locatario.endereco)
  linha(ctx)

  escreverTexto(ctx, 'CÔMODOS', { tamanho: 12, negrito: true })
  ctx.y -= 4

  const comodosOrdenados = [...dados.comodos].sort((a, b) => a.ordem - b.ordem)
  for (const comodo of comodosOrdenados) {
    const nome = comodo.nomePersonalizado.trim() || labelTipoComodo(comodo.tipo)
    escreverTexto(ctx, nome, { tamanho: 12, negrito: true, cor: rgb(0.11, 0.23, 0.42) })
    if (comodo.observacoes) escreverTexto(ctx, comodo.observacoes, { tamanho: 9 })

    const itens = dados.itens
      .filter((item) => item.comodoId === comodo.id)
      .sort((a, b) => a.ordem - b.ordem)

    for (const item of itens) {
      escreverTexto(ctx, `${item.nome} — ${ROTULO_ESTADO[item.estado]}`, {
        tamanho: 10,
        negrito: true,
      })
      if (item.descricao) escreverTexto(ctx, item.descricao, { tamanho: 9 })

      const fotosItem = dados.fotos.filter(
        (foto) => foto.targetType === 'item' && foto.targetId === item.id,
      )
      for (const foto of fotosItem) {
        await desenharImagem(ctx, doc, foto.blob, 260, 200)
        if (foto.legenda) {
          escreverTexto(ctx, foto.legenda, { tamanho: 8, cor: rgb(0.45, 0.45, 0.45) })
        }
      }
    }

    const fotosComodo = dados.fotos.filter(
      (foto) => foto.targetType === 'comodo' && foto.targetId === comodo.id,
    )
    for (const foto of fotosComodo) {
      await desenharImagem(ctx, doc, foto.blob, 260, 200)
      if (foto.legenda) {
        escreverTexto(ctx, foto.legenda, { tamanho: 8, cor: rgb(0.45, 0.45, 0.45) })
      }
    }
    linha(ctx)
  }

  escreverTexto(ctx, 'OBSERVAÇÕES GERAIS', { tamanho: 11, negrito: true })
  escreverTexto(ctx, dados.vistoria.observacoesGerais || 'Nenhuma observação registrada.', {
    tamanho: 10,
  })
  linha(ctx)

  if (dados.contrato.observacoes) {
    escreverTexto(ctx, 'OBSERVAÇÕES DO CONTRATO', { tamanho: 11, negrito: true })
    escreverTexto(ctx, dados.contrato.observacoes, { tamanho: 10 })
    linha(ctx)
  }

  if (dados.eventos.length > 0) {
    escreverTexto(ctx, 'HISTÓRICO DE PAUSA E RETOMADA', { tamanho: 11, negrito: true })
    const eventosOrdenados = [...dados.eventos].sort((a, b) => a.dataHora.localeCompare(b.dataHora))
    for (const evento of eventosOrdenados) {
      const rotulo = evento.tipo === 'pausa' ? 'Paralisada em' : 'Retomada em'
      escreverTexto(
        ctx,
        `${rotulo}: ${dataHoraFormatada(evento.dataHora)}${evento.observacao ? ` — ${evento.observacao}` : ''}`,
        { tamanho: 9 },
      )
    }
    linha(ctx)
  }

  escreverTexto(ctx, 'ASSINATURAS', { tamanho: 11, negrito: true })
  for (const assinatura of dados.assinaturas) {
    escreverTexto(ctx, `${assinatura.papel.toUpperCase()} — ${assinatura.signatario}`, {
      tamanho: 9,
      negrito: true,
    })
    await desenharImagem(ctx, doc, assinatura.blob, 200, 70)
    escreverTexto(ctx, dataHoraFormatada(assinatura.dataHora), {
      tamanho: 8,
      cor: rgb(0.45, 0.45, 0.45),
    })
  }

  const totalPaginas = doc.getPageCount()
  doc.getPages().forEach((pagina, indice) => {
    pagina.drawText(`Página ${indice + 1} de ${totalPaginas}`, {
      x: LARGURA - MARGEM - 110,
      y: 24,
      size: 8,
      font: fonte,
      color: rgb(0.5, 0.5, 0.5),
    })
    pagina.drawText('Vistoria Fácil', {
      x: MARGEM,
      y: 24,
      size: 8,
      font: fonte,
      color: rgb(0.5, 0.5, 0.5),
    })
  })

  const bytes = await doc.save()
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return new Blob([buffer], { type: 'application/pdf' })
}
