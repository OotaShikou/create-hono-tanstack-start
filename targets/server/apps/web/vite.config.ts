import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { API_PORT, WEB_PORT } from '@app/api/limits'

const apiOrigin = `http://localhost:${process.env.API_PORT ?? API_PORT}`

export default defineConfig({
  server: { port: WEB_PORT, strictPort: true, proxy: { '/api': apiOrigin } },
  resolve: { tsconfigPaths: true },
  define: { 'import.meta.env.VITE_API_URL': '""' },
  plugins: [tailwindcss(), tanstackStart(), viteReact()],
})
