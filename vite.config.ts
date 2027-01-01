import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Servi sur GitHub Pages à l'adresse https://erainel.github.io/play/
// `npm run build:artifact` produit une version à chemins relatifs, sans service worker et en mode local,
// pour l'afficher comme artefact dans Claude (une page d'artefact ne peut pas joindre Supabase).
export default defineConfig(({ mode }) => mode === 'artifact' ? {
  base: './',
  build: { outDir: 'dist-artifact' },
  plugins: [
    react(),
    {
      name: 'artifact-meta',
      transformIndexHtml: (html: string) => html
        .replace('<title>play</title>', '<title>play · mini-jeux</title>\n    <meta name="claude:search" content="Application de mini-jeux quotidiens : un jeu par jour (calcul mental, tir au but, mots liés…), calendrier des jours réussis, classement et personnages à débloquer. Design moderne à dégradés, mode clair et sombre. Version de démonstration où comptes et scores restent dans le navigateur." />'),
    },
  ],
} : {
  base: '/play/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'play · un mini-jeu par jour',
        short_name: 'play',
        description: 'Un mini-jeu par jour, des classements et des personnages à débloquer.',
        lang: 'fr',
        theme_color: '#5B3CF5',
        background_color: '#F8F8FC',
        display: 'standalone',
        start_url: '/play/',
        scope: '/play/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/play/index.html',
        importScripts: ['push-sw.js'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts' },
          },
        ],
      },
    }),
  ],
})
