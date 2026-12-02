# Especificação de Design — Sistema de Vistoria de Entrada e Saída de Imóveis

**Data:** 2026-12-01
**Status:** Decisão de arquitetura aprovada (estrutura B — local-first); aguardando revisão final deste documento.

---

## 1. Visão geral

Aplicativo para registrar vistorias de **entrada** e **saída** de imóveis alugados. O usuário percorre o imóvel dividido em **cômodos**, registra **observações** e **fotos** por item, identifica **locador**, **locatário**, **imobiliária** e o **período de locação**, e ao final gera um **relatório em PDF**.

O app roda no **celular** (captura no local) e no **desktop** (gestão, arquivo e relatórios). Não há servidor: os dados vivem no próprio dispositivo e trafegam entre dispositivos por um **arquivo de exportação/importação**.

---

## 2. Decisões de arquitetura

| Decisão | Escolha | Justificativa |
| --- | --- | --- |
| Estrutura geral | **B — Local-first, sem servidor** | Escolha do usuário. Zero custo, zero credencial, dados sob controle do usuário. |
| Persistência | **IndexedDB via Dexie** | Suporta grandes volumes de dados e **Blobs de fotos** diretamente no navegador. |
| Fotos | Capturadas no navegador (`capture="environment"`), **comprimidas no cliente** antes de salvar | Reduz o consumo de quota do IndexedDB e o tamanho do arquivo exportado. |
| Sincronização celular ↔ desktop | **Exportar/importar um `.zip`** (transferência manual por e-mail, Drive, WhatsApp ou cabo) | Único mecanismo compatível com "sem servidor". Explícito e previsível para o usuário. |
| Relatório | **PDF gerado no cliente** (pdf-lib) | Nenhum serviço externo; funciona offline. |
| Autenticação | **Nenhuma**. Um campo simples de "inspetor responsável" nas configurações locais | Não há multiusuário no MVP; evita complexidade desnecessária. |
| Publicação | **Site estático (PWA)** — GitHub Pages, Netlify ou qualquer host estático | Todo o código versionado no GitHub; sem infraestrutura a gerenciar. |

### Trade-off aceito

Sem sincronização automática. Mitigações obrigatórias no MVP:

1. **Backup automático:** exportar um `.zip` de backup a cada N vistorias e avisar o usuário quando exportar (configurável, padrão a cada 5 vistorias).
2. **Aviso de quota:** se o navegador estiver perto do limite de armazenamento, bloquear novas fotos e sugerir exportar + limpar.
3. **Exportação sempre disponível** no dashboard, com um botão de destaque.

---

## 3. Stack tecnológica

- **React + TypeScript + Vite** (base do app)
- **vite-plugin-pwa** (service worker → funcionamento offline e instalação como app)
- **Tailwind CSS** (layout responsivo: coluna no celular, grade no desktop)
- **React Router** (navegação)
- **React Hook Form + Zod** (formulários e validação)
- **Dexie** (IndexedDB)
- **jszip** (exportação/importação)
- **browser-image-compression** (compressão de fotos no cliente)
- **pdf-lib** (geração do PDF)
- **lucide-react** (ícones), **date-fns** (datas)
- **Vitest + Testing Library + ESLint** (testes e qualidade)
- **GitHub Actions** (lint, test, build no push)

**Sem variáveis de ambiente secretas.** O `.env.example` não é necessário; o README documenta apenas a porta de dev e o comando de build.

---

## 4. Modelo de dados (tabelas Dexie)

Todas as entidades têm `id: string` (UUID), `createdAt` e `updatedAt` (ISO string). IDs estáveis são essenciais para o merge na importação.

| Tabela | Campos principais |
| --- | --- |
| `imobiliarias` | nome, cnpj, endereco, telefone, email, logo? (Blob) |
| `imoveis` | endereco, complemento, cidade, uf, cep, tipo, area, caracteristicas |
| `locadores` | nome, cpfCnpj, telefone, email, endereco |
| `locatarios` | nome, cpf, telefone, email, endereco |
| `contratos` | numero, imovelId, locadorId, locatarioId, imobiliariaId, inicio, fim, valorAluguel, observacoes |
| `vistorias` | tipo (`entrada` \| `saida`), contratoId, data, inspetor, status (`rascunho` \| `concluida`), observacoesGerais |
| `comodos` | vistoriaId, tipo (`sala`, `cozinha`, `quarto`, `banheiro`, `varanda`, `garagem`, `outro`), nomePersonalizado, observacoes, ordem |
| `itensComodo` | comodoId, nome (`parede`, `piso`, `teto`, `porta`, `janela`, `eletrica`, `hidraulica`, `outro`), estado (`bom` \| `regular` \| `danificado`), descricao, ordem |
| `fotos` | targetType (`comodo` \| `item`), targetId, blob, legenda, dataHora, latitude?, longitude?, ordem |
| `assinaturas` | vistoriaId, signatario, papel (`inspetor` \| `locador` \| `locatario` \| `imobiliaria`), blob, dataHora |
| `config` | chave, valor — ex.: `inspetorPadrao`, `backupAposNVistorias`, `versaoExport` |

**Relacionamentos:** por `id`, sem foreign keys do banco. A camada de acesso a dados (`db/`) centraliza consultas e exclusões em cascata (ex.: excluir vistoria remove cômodos, itens, fotos e assinaturas associados).

---

## 5. Módulos / componentes

| Módulo | Responsabilidade |
| --- | --- |
| `db/` | Schema Dexie, repositórios por entidade, cascade delete, consultas |
| `services/export-import` | Montar/validar `.zip`, merge por ID com resolução por `updatedAt`, substituição total |
| `services/pdf` | Mapear vistoria → documento PDF (capa, dados, cômodos, fotos, assinaturas) |
| `services/image` | Comprimir foto, gerar thumbnail, verificar quota |
| `components/CameraCapture` | `<input capture>` no celular + upload no desktop, preview e legenda |
| `components/RoomChecklist` | Lista de itens por cômodo com estado e observação; modelos padrão por tipo de cômodo |
| `components/PhotoGallery` | Grid de fotos do cômodo/item, com legenda e remoção |
| `pages/WizardVistoria` | Fluxo em etapas de cadastro da vistoria |
| `pages/Comparativo` | Entrada vs saída, lado a lado, com itens divergentes destacados |
| `pages/Dashboard` | Lista/filtro de vistorias, backup e importação |
| `pages/Cadastros` | CRUD de imobiliárias, imóveis, pessoas e contratos |
| `pages/Relatorio` | Prévia e download do PDF |

---

## 6. Fluxos principais

### 6.1 Nova vistoria (wizard)

1. **Imóvel/Contrato** — selecionar contrato existente ou cadastrar novo (com locador, locatário, imobiliária e período).
2. **Participantes** — conferir/editar dados e definir inspetor.
3. **Cômodos** — adicionar cômodos; para cada um, marcar itens do checklist, anexar fotos e escrever observações.
4. **Observações gerais** — texto livre.
5. **Assinaturas** — capturar assinatura de cada participante (desenho na tela ou foto da assinatura).
6. **Revisão/Finalizar** — resumo; ao concluir, status muda para `concluida` e dispara aviso de backup.

O wizard salva como **rascunho a cada etapa** (persistência incremental), evitando perda ao fechar o app.

### 6.2 Captura de foto

`CameraCapture` → comprime (max. ~1600px, JPEG qualidade ~0.7) → gera thumbnail → salva Blob na tabela `fotos` com data/hora e legenda. No desktop, o mesmo componente aceita arrastar/soltar arquivos.

### 6.3 Exportação

`ExportImport.exportar()` → lê todas as tabelas → escreve `manifest.json` (versão do formato, data, contagens, `appVersion`), `dados/<tabela>.json` (Arrays por tabela) e `arquivos/<tabela>-<id>-<campo>.bin` para cada Blob → gera `.zip` com JSZip → download.

### 6.4 Importação

`ExportImport.importar(zip)`:
1. Validar `manifest.json` (versão compatível, estrutura íntegra).
2. Ler `dados/<tabela>.json` e restaurar os Blobs a partir de `arquivos/`.
3. Perguntar ao usuário: **Mesclar** ou **Substituir tudo**.
4. **Mesclar:** para cada registro, se o ID não existe, inserir; se existe, manter o `updatedAt` mais recente; concatenar fotos sem duplicar IDs.
5. **Substituir:** apagar todas as tabelas e inserir o conteúdo do arquivo.
6. Mostrar relatório do que foi importado (contagens por tabela) e erros encontrados.

### 6.5 Geração de PDF

`services/pdf` → capa com imobiliária/imóvel/período → dados de locador e locatário → um bloco por cômodo (itens com estado e fotos) → observações gerais → assinaturas → download. Respeita pagination e evita cortar fotos no meio da página.

### 6.6 Comparativo entrada ↔ saída

Para o mesmo `contratoId`, buscar a vistoria de entrada e a de saída. Exibir cômodos alinhados; para cada item, mostrar `estadoEntrada` vs `estadoSaida`. Destacar em vermelho os itens que pioraram (`bom → regular/danificado` ou `regular → danificado`). Mostrar fotos das duas vistorias lado a lado quando existirem.

---

## 7. Tratamento de erros

| Situação | Comportamento |
| --- | --- |
| Quota de armazenamento excedida | Captura bloqueada com mensagem clara; sugerir exportar e remover fotos antigas |
| `.zip` inválido ou versão incompatível | Importação abortada sem alterar dados; mensagem com o motivo |
| Conflito de merge | Resolvido por `updatedAt` mais recente; logado no relatório de importação |
| Foto corrompida/ilegível | Ignorada no PDF com placeholder "foto indisponível"; registrada no relatório |
| Contrato sem vistoria de entrada para comparar | Tela de comparativo mostra estado vazio com orientação |
| Service worker indisponível (ex.: HTTP) | App continua funcionando online; aviso discreto sobre perda do modo offline |

---

## 8. Testes

- **Unitários (Vitest):** validações Zod, lógica de merge/importação, resolução de conflitos por `updatedAt`, mapeamento de dados para PDF, detectar itens que pioraram no comparativo.
- **Componentes (Testing Library):** wizard avança/retorna e persiste rascunho; checklist renderiza itens por tipo de cômodo; galeria remove foto.
- **Integração (DB em memória/fake-indexeddb):** cascade delete, export → import round-trip sem perda de dados.
- **E2E (opcional, se viável):** fluxo completo — cadastrar contrato → vistoria com fotos → exportar → importar → gerar PDF.

**Critérios de aceite do MVP:** exportar e importar um `.zip` preserva 100% dos registros e fotos; PDF gerado contém todos os blocos esperados; comparativo destaca corretamente os itens que pioraram.

---

## 9. Estrutura do repositório (GitHub)

```
/
├── .github/workflows/ci.yml
├── public/                  # ícones PWA, manifest
├── src/
│   ├── components/
│   ├── db/
│   ├── pages/
│   ├── services/
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
├── docs/superpowers/specs/  # este documento
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── .gitignore
└── README.md                # setup, dev, build, deploy estático, fluxo de backup
```

**Nota GitHub:** o diretório de trabalho ainda não é um repositório Git. Inicializarei `git init` e farei o commit inicial deste spec para que o histórico já nasça pronto para `git remote add` + `push`.

---

## 10. Fora do escopo do MVP (YAGNI)

Autenticação/multiusuário, sincronização automática em nuvem, assinatura digital com validade jurídica (ICP-Brasil), notificações por e-mail, múltiplos idiomas, app nativo nas lojas, painel financeiro de aluguéis, geolocalização obrigatória (campo opcional já previsto no modelo).

---

## 11. Próximos passos

1. Revisão deste spec pelo usuário.
2. Criação do plano de implementação (writing-plans, ou plano manual caso a skill não esteja disponível neste ambiente).
3. Implementação incremental, com commits atômicos.
