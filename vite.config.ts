import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.VITE_BASE_PATH || '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'pwa-192.png',
        'pwa-512.png',
        'art/*.jpg',
        'fonts/*.woff2',
      ],
      manifest: {
        name: 'GiuliaMap — Jardim de Estudos',
        short_name: 'GiuliaMap',
        description:
          'Roadmap pessoal de estudos para Engenharia de Software, UX/UI, Dados e IA Aplicada — desenhado para foco com TDAH.',
        theme_color: '#2B3F33',
        background_color: '#F5F2E9',
        display: 'standalone',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,json}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('mermaid')) return 'mermaid'
        },
      },
    },
  },
})
