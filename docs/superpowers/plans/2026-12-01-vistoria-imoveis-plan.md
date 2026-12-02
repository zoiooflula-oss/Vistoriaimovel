# Plano de Implementação — Sistema de Vistoria de Imóveis

**Spec de origem:** `docs/superpowers/specs/2026-12-01-vistoria-imoveis-design.md`
**Data:** 2026-12-01

---

## Fase 1 — Fundação do projeto

1. `package.json` com dependências e scripts (`dev`, `build`, `test`, `lint`, `preview`).
2. Configurações: `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts` (PWA), `tailwind.config.js`, `postcss.config.js`, `index.html`, `.gitignore`.
3. `src/index.css` (Tailwind + estilos base), `src/main.tsx`, `src/App.tsx` com roteamento.
4. `README.md` com setup, dev, build, deploy estático e fluxo de backup.

**Saída:** `npm run dev` e `npm run build` funcionando.

## Fase 2 — Tipos e persistência

5. `src/types/index.ts` — todas as interfaces do modelo de dados.
6. `src/db/schema.ts` — Dexie com as 10 tabelas e índices.
7. `src/db/repository.ts` — CRUD, `upsert`, cascade delete, `exportarTudo`, `importarTudo`.
8. `src/db/templates.ts` — modelos padrão de itens por tipo de cômodo.

**Saída:** camada de dados testável e independente de UI.

## Fase 3 — Serviços

9. `src/services/image.ts` — compressão, thumbnail, checagem de quota.
10. `src/services/exportImport.ts` — gerar/validar `.zip`, mesclar/substituir com resolução por `updatedAt`.
11. `src/services/pdf.ts` — relatório PDF completo (capa, participantes, cômodos, fotos, assinaturas).
12. `src/services/comparativo.ts` — alinhar entrada/saída e detectar itens que pioraram.

**Saída:** serviços com testes unitários.

## Fase 4 — Shell e Dashboard

13. `src/components/Layout.tsx` — navegação responsiva (sidebar desktop / bottom-nav celular).
14. `src/pages/Dashboard.tsx` — lista filtrável de vistorias, destaque de backup/importação.

## Fase 5 — Cadastros

15. `src/pages/Cadastros.tsx` — abas para imobiliárias, imóveis, locadores, locatários e contratos, com formulários validados.

## Fase 6 — Wizard de vistoria

16. `src/components/CameraCapture.tsx`, `PhotoGallery.tsx`, `RoomChecklist.tsx`, `SignaturePad.tsx`.
17. `src/pages/WizardVistoria.tsx` — 6 etapas com persistência de rascunho a cada etapa.

## Fase 7 — Detalhe, relatório e comparativo

18. `src/pages/VistoriaDetalhe.tsx` — visualização completa + botão de PDF.
19. `src/pages/Comparativo.tsx` — entrada vs saída com destaque de divergências.
20. `src/pages/Configuracoes.tsx` — inspetor padrão e gatilho de backup.

## Fase 8 — Qualidade e entrega

21. Testes (Vitest) para merge/import, comparativo, validações e DB round-trip.
22. `.github/workflows/ci.yml` (lint + test + build).
23. Commit final e orientações para subir ao GitHub.

---

## Decisões de implementação

- **IDs:** `crypto.randomUUID()` (com fallback para browsers antigos).
- **Datas:** ISO strings; exibição com `date-fns` (`pt-BR`).
- **Fotos:** `browser-image-compression` (max 1600px, 0.7 quality) antes de salvar no IndexedDB.
- **PDF:** `pdf-lib` com fonte padrão (Helvetica); fotos embutidas via `embedPng`/`embedJpg`.
- **Quota:** checagem via `navigator.storage.estimate()` antes de salvar foto.
- **Merge:** `updatedAt` mais recente vence; nunca duplicar IDs.
- **Navegação:** `/`, `/cadastros`, `/vistoria/nova`, `/vistoria/:id`, `/comparar`, `/configuracoes`.
