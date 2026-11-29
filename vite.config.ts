import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { contentPlugin } from './scripts/content-plugin'
import { resolveBase, resolveSiteUrl } from './scripts/site-env'

const base = resolveBase()

export default defineConfig(({ isSsrBuild }) => ({
  // GitHub Pages publica em /nome-do-repositorio/ — ver scripts/site-env.ts
  base,
  plugins: [react(), tailwindcss(), contentPlugin()],
  define: {
    __SITE_URL__: JSON.stringify(resolveSiteUrl(base)),
  },
  build: {
    target: 'es2022',
    rollupOptions: isSsrBuild
      ? undefined
      : {
          input: {
            main: 'index.html',
            admin: 'admin/index.html',
          },
          output: {
            // Bibliotecas em arquivos separados: continuam em cache quando só o conteúdo da loja muda
            manualChunks(id: string) {
              if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
              if (id.includes('node_modules/react-router')) return 'router'
              if (id.includes('virtual:content')) return 'conteudo'
              if (id.includes('virtual:exemplo')) return 'exemplo'
            },
          },
        },
  },
  server: {
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}))
