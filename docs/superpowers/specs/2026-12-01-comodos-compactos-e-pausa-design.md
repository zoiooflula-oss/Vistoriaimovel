# Especificação de Design — Cômodos compactos e pausa/retomada de vistoria

**Data:** 2026-12-01
**Status:** Aprovado pelo usuário em 2026-12-01.

---

## 1. Contexto

Ajustes incrementais sobre o MVP já implementado:

1. A área de cômodos do wizard fica longa: adicionar um cômodo obriga a rolar até o final, e cada item ocupa bastante espaço.
2. Uma vistoria inacabada precisa poder ser **paralisada** e retomada depois, com registro de **quando parou e quando reiniciou** constando no relatório PDF.

A captura de fotos por cômodo/item já existe (`CameraCapture` com `capture="environment"`) e **não é alterada** por esta especificação.

---

## 2. Parte A — Cômodos compactos (acordeão)

- Cada cômodo passa a ser um card recolhível. O cabeçalho permanece visível com: nome personalizado (ou tipo), contador de itens com problema (`regular`/`danificado`) e contador de fotos, além de uma seta de abrir/fechar.
- Somente um cômodo fica expandido por vez. Ao adicionar um novo cômodo, os demais recolhem automaticamente e o novo é trazido para a área visível com `scrollIntoView({ behavior: 'smooth', block: 'start' })`.
- Dentro de um cômodo expandido, cada **item começa recolhido**, mostrando nome, estado e quantidade de fotos. Um clique expande descrição e captura de fotos daquele item.
- Estado de expansão do cômodo vive no `WizardVistoria` (`comodoExpandido: string | null`); o estado dos itens é local ao `RoomChecklist`.
- Alternativas descartadas: abas por cômodo e paginação (mais mudança no fluxo do wizard, sem benefício sobre o acordeão).

---

## 3. Parte B — Pausa e retomada

### 3.1 Modelo de dados

- `StatusVistoria` passa a ser `'rascunho' | 'paralisada' | 'concluida'`.
- Nova entidade `EventoVistoria`: `id`, `vistoriaId`, `tipo` (`'pausa' | 'retomada'`), `dataHora` (ISO), `observacao`, `createdAt`, `updatedAt`.
- `Vistoria` ganha `etapaAtual: number` para retomar exatamente na etapa em que parou.
- Nova tabela Dexie `eventosVistoria` (versão 2 do schema), incluída em `exportarTudo`, `substituirTudo`, `TABELAS` e na exclusão em cascata de vistoria.

### 3.2 Serviço `services/vistoria.ts`

Centraliza a lógica, mantendo os componentes finos:

- `pausarVistoria(id, patch?)` — salva o estado atual da vistoria (inclusive `etapaAtual`, inspetor e observações), muda o status para `paralisada` e cria o evento `pausa`.
- `retomarVistoria(id)` — cria o evento `retomada`, muda o status para `rascunho`.
- `listarEventos(id)` — eventos ordenados por `dataHora`.

### 3.3 Interfaces

- **Wizard:** botão "Pausar vistoria" disponível em qualquer etapa. A cada mudança de etapa, `etapaAtual` é persistida.
- **Rota nova:** `/vistoria/:id/editar` reabre uma vistoria existente com todos os dados (contrato, partes, cômodos, itens, fotos, assinaturas) e na etapa salva.
- **Dashboard:** badge "Paralisada", filtro de status inclui `paralisada`, e botão "Retomar" para vistorias paralisadas.
- **Detalhe:** badge "Paralisada", botão "Editar vistoria" (para rascunhos e paralisadas) e linha do tempo dos eventos.
- **PDF:** nova seção "Histórico de pausa e retomada" com data/hora de cada evento. Se não houver eventos, a seção é omitida.

### 3.4 Alternativa descartada

Campos `pausadaEm` / `retomadaEm` diretamente na vistoria: perderia o histórico quando houvesse mais de um ciclo de pausa.

---

## 4. Tratamento de erros e compatibilidade

- Vistorias antigas sem `etapaAtual` são tratadas como etapa 0.
- Backup `.zip` com formato antigo continua aceito; registros sem `eventosVistoria` são tratados como lista vazia.
- Pausar sem vistoria salva (`vistoriaId` nulo) é impossibilitado: o botão só aparece após a vistoria existir.

---

## 5. Testes

- Unitários para `pausarVistoria` / `retomarVistoria` (status, eventos, timestamps) e para exclusão em cascata incluindo eventos.
- Smoke test no navegador: criar vistoria → adicionar cômodo (com recolhimento automático) → pausar → retomar → verificar histórico no PDF.

---

## 6. Fora do escopo

Alterações no mecanismo de fotos, assinatura digital, sincronização automática e multiusuário.
