import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Caminhos relativos permitem servir o build em qualquer host estático e dentro do WebView do APK.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Vistoria Fácil',
        short_name: 'Vistoria',
        description: 'Sistema de vistoria de entrada e saída de imóveis alugados',
        lang: 'pt-BR',
        theme_color: '#0f172a',
        background_color: '#f8fafc',
        display: 'standalone',
        // Relativo para funcionar tanto na raiz quanto em /Vistoriaimovel/ no GitHub Pages.
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
