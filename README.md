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

Requisitos: **Node.js 24+** e npm (necessário para o Capacitor 9).

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal.

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento no PC |
| `npm run phone` | Servidor na rede local para abrir no celular |
| `npm run build` | Type-check + build de produção (gera `dist/`) |
| `npm run preview` | Serve o build localmente |
| `npm test` | Testes unitários |
| `npm run lint` | ESLint |

## Como usar no celular

Há três caminhos, do mais rápido ao mais completo:

### 1. Navegador na mesma Wi-Fi (imediato)

```bash
npm run phone
```

O Vite mostra a URL da rede (por exemplo `http://192.168.1.10:5173`). Abra essa URL no navegador do celular conectado à mesma Wi-Fi. O app funciona normalmente — cadastros, fotos com a câmera, PDF e backup. Como é HTTP (não HTTPS), o service worker não ativa: não há instalação como app nem funcionamento offline nesse modo.

### 2. PWA instalável (recomendado)

Publique o build em um host HTTPS estático (GitHub Pages, Netlify ou Cloudflare Pages) apontando para `dist/`. No celular, abra a URL e use **Adicionar à tela inicial**. O app passa a abrir como um aplicativo e funciona offline (o service worker é gerado automaticamente pelo `vite-plugin-pwa`).

> O build usa caminhos relativos (`base: './'`) e `HashRouter`, então funciona tanto na raiz quanto em subpastas, sem exigir redirecionamento do servidor.

### 3. APK Android (via GitHub Actions)

Não é preciso ter Android Studio na sua máquina. A cada push em `main` (ou ao disparar manualmente o workflow **Build Android APK**), o GitHub compila o APK e disponibiliza o arquivo `vistoria-facil-apk` em **Actions → última execução → Artifacts**. Baixe, extraia o `.zip` e instale o `app-debug.apk` no celular (é preciso permitir "instalar apps de fontes desconhecidas").

Se preferir gerar localmente, instale JDK 21 + Android SDK e rode:

```bash
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

Outra opção sem código: publicar a versão PWA e usar o [PWABuilder](https://www.pwabuilder.com/) para gerar um APK a partir da URL.

## Publicando no GitHub

1. Repositório deste projeto: `https://github.com/zoiooflula-oss/Vistoriaimovel.git`.
2. Em um clone local:

   ```bash
   git remote add origin https://github.com/zoiooflula-oss/Vistoriaimovel.git
   git push -u origin main
   ```

3. O GitHub Actions (`.github/workflows/ci.yml`) roda lint, testes e build a cada push.
4. O workflow `.github/workflows/apk.yml` gera o APK Android a cada push em `main`.
5. **Link gratuito para usar o app:**

   **https://zoiooflula-oss.github.io/Vistoriaimovel/**

   O workflow `.github/workflows/deploy.yml` gera o build e publica na branch `gh-pages` a cada push em `main`. No GitHub, em **Settings → Pages**, a fonte deve ser **Deploy from a branch → gh-pages / root**. O link já vem com HTTPS e permite instalar o app na tela inicial do celular (PWA funciona offline).

   Se o GitHub mostrar a aba de Pages sem a opção de fonte, abra diretamente `https://github.com/zoiooflula-oss/Vistoriaimovel/settings/pages` — é a página correta (a do repositório, não a da conta).

   Se preferir outro host gratuito, o build também funciona no Netlify ou Cloudflare Pages apontando para `dist` (comando `npm run build`).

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
