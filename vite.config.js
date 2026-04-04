import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import svgr from 'vite-plugin-svgr';
import { VitePWA } from 'vite-plugin-pwa';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig(({ mode }) => {
  // On charge les variables d'environnement ici
  const env = loadEnv(mode, process.cwd());

  // On définit l'URL cible (target) dynamiquement ou via le port 8082 par défaut
  const target = env.VITE_API_TARGET || 'http://localhost:8082';

  return {
    server: {
      port: 3000,
      proxy: {
        '/api/socket': {
          target: target,
          ws: true,
          changeOrigin: true,
          timeout: 30000,
          proxyTimeout: 30000,
        },
        '/api': {
          target: target,
          ws: true,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'build',
    },
    plugins: [
      svgr(),
      react(),
      VitePWA({
        includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
        workbox: {
          navigateFallbackDenylist: [/^\/api/],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,woff,woff2,mp3}'],
        },
        manifest: {
          short_name: 'WayTracker',
          name: 'WayTracker - Système de suivi',
          theme_color: '#ffffff', // Note: ${colorPrimary} ne fonctionnera pas ici, utilise une valeur hex
          icons: [
            {
              src: 'pwa-64x64.png',
              sizes: '64x64',
              type: 'image/png',
            },
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
      }),
      viteStaticCopy({
        targets: [
          { src: 'node_modules/@mapbox/mapbox-gl-rtl-text/dist/mapbox-gl-rtl-text.js', dest: '' },
        ],
      }),
    ],
  };
});
