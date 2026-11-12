import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // Dev mirrors production: /api goes to Pollinations with the key added here,
  // so the key never reaches the browser. Put POLLINATIONS_KEY in .env.local.
  const { POLLINATIONS_KEY } = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, './src') },
    },
    server: {
      port: 5180,
      strictPort: true,
      host: true,
      proxy: {
        '/api': {
          target: 'https://gen.pollinations.ai',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api/, ''),
          headers: { Authorization: `Bearer ${POLLINATIONS_KEY ?? ''}` },
        },
      },
    },
  }
})
