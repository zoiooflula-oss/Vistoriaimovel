# Vistoria Fácil

Sistema **local-first** para vistorias de **entrada e saída** de imóveis alugados. Roda no celular (captura de fotos no local) e no desktop (gestão e relatórios), **sem servidor e sem custo**.

Todos os dados — incluindo as fotos — ficam no **IndexedDB do navegador**. Para levar as informações do celular ao desktop, exporte um backup `.zip` e importe-o no outro dispositivo.

## Funcionalidades

- Cadastro de **imobiliárias, imóveis, locadores, locatários e contratos** (com período de locação).
- Vistoria em 6 etapas: contrato → participantes → cômodos → observações → assinaturas → revisão.
- Imóvel dividido em **cômodos**, cada um com **checklist de itens** (bom / regular / danificado), **fotos** e **observações**.
- Fotos comprimidas no próprio navegador antes de salvar.
- **Relatório em PDF** gerado no cliente, com fotos e assinaturas.
- **Comparativo entrada × saída**, destacando itens que pioraram.
- **Backup/importação** em `.zip` com opção de mesclar ou substituir dados.
- Funciona offline (PWA) e pode ser instalado como app na tela inicial.

## Tecnologias

React + TypeScript + Vite + Tailwind CSS · Dexie (IndexedDB) · JSZip · pdf-lib · browser-image-compression · React Hook Form + Zod · Vitest.

## Como executar

Requisitos: **Node.js 20+** e npm.

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal. No celular, use a mesma rede Wi-Fi e acesse o IP exibido pelo Vite.

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Type-check + build de produção (gera `dist/`) |
| `npm run preview` | Serve o build localmente |
| `npm test` | Testes unitários |
| `npm run lint` | ESLint |

## Publicando no GitHub

1. Crie um repositório vazio no GitHub.
2. No diretório do projeto:

   ```bash
   git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
   git push -u origin main
   ```

3. O GitHub Actions (`.github/workflows/ci.yml`) roda lint, testes e build a cada push.
4. Para publicar como site (GitHub Pages):
   - Em **Settings → Pages**, selecione **GitHub Actions** como fonte, **ou**
   - use o Netlify/Vercel apontando para o build `npm run build` com diretório `dist`.

> **Importante:** nunca commite fotos ou dados reais de vistorias. Todo o conteúdo fica no navegador de cada dispositivo; o repositório contém apenas código.

## Fluxo de uso entre celular e desktop

1. No celular: crie a vistoria, tire as fotos e conclua.
2. No celular: toque em **Início → Exportar backup (.zip)** e envie o arquivo para o desktop (e-mail, Drive, WhatsApp ou cabo).
3. No desktop: **Início → Importar backup → Mesclar com dados atuais**.
4. No desktop: abra a vistoria e gere o PDF, ou use **Comparar** para ver entrada × saída.

O app avisa quando várias vistorias forem concluídas sem backup (limite configurável em **Ajustes**).

## Estrutura

```
src/
  components/   # UI reutilizável (câmera, galeria, checklist, assinatura, formulário)
  db/           # schema Dexie, repositório e modelos de cômodos
  pages/        # Dashboard, Cadastros, Wizard, Detalhe, Comparativo, Ajustes
  services/     # imagem, backup/importação, PDF e comparativo
  types/        # interfaces do modelo de dados
  utils/        # formatação de datas
docs/superpowers/
  specs/        # especificação de design
  plans/        # plano de implementação
```

## Limitações conhecidas

- Sem sincronização automática: a transferência é feita por arquivo `.zip`.
- O armazenamento depende da cota do navegador; o app avisa quando ela está perto do limite.
- Assinaturas são desenhadas na tela (não têm validade jurídica ICP-Brasil).
- Limpar dados do navegador apaga as vistorias — exporte backup antes.
