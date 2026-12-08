import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite'
import { API_PORT } from '@app/api/limits'

export default defineConfig({
  server: { port: API_PORT, strictPort: true, cors: false },
  plugins: [cloudflare()],
})
