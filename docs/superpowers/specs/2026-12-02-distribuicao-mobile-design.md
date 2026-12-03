# Especificação de Design — Execução e distribuição mobile

**Data:** 2026-12-02
**Status:** Aprovado pelo usuário.

## 1. Objetivo

Permitir usar o sistema no celular de três formas: navegador na rede local, PWA instalável via HTTPS e APK Android gerado sem precisar de Android SDK na máquina do usuário.

## 2. Decisões

| Item | Decisão | Motivo |
| --- | --- | --- |
| Build | `base: './'` | Caminhos relativos funcionam em subpastas e dentro do WebView do APK. |
| Rotas | `HashRouter` | Evita 404 em hosts estáticos e no `file://` do WebView. |
| Rede local | script `npm run phone` (`vite --host 0.0.0.0`) | Acesso imediato pelo IP do PC na mesma Wi-Fi. |
| PWA | `vite-plugin-pwa` (já configurado) | Instalação e offline exigem HTTPS; hospedagem estática resolve. |
| Link público gratuito | GitHub Pages publicando na branch `gh-pages` | O repositório já está no GitHub; HTTPS e URL pública sem custo. O `actions/configure-pages` falhou porque exigia habilitar Pages via API com token admin; o deploy via branch `gh-pages` funcionou. URL: `https://zoiooflula-oss.github.io/Vistoriaimovel/`. |
| APK | Capacitor 9 + GitHub Actions | A máquina de desenvolvimento não tem JDK/Android SDK; o runner do GitHub tem. |
| Versão do Node | 24 | Exigência do `@capacitor/cli` 9. |
| Versão do JDK | 21 (Temurin) no workflow | Compatível com Capacitor 9. |

## 3. Artefatos adicionados

- `capacitor.config.ts` (`appId: com.vistoriafacil.app`, `webDir: dist`).
- `.github/workflows/deploy.yml` — build web → `peaceiris/actions-gh-pages` publicando `dist/` na branch `gh-pages`.
- `.github/workflows/apk.yml` — build web → `npx cap add android` → `npx cap sync android` → `./gradlew assembleDebug` → upload do artifact.
- `.gitignore` — `android/`, `*.apk`, `*.zip` (o projeto Android gerado e o ZIP não entram no repositório).
- README com os três caminhos de uso no celular.

## 4. Fora do escopo

Publicação automatizada na Play Store, assinatura de release com keystore, notificações push e sincronização automática entre dispositivos (o backup por `.zip` permanece).
