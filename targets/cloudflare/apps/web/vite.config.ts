import { defineConfig, loadEnv } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { CLOUDFLARE_PREVIEW_PORT, WEB_PORT } from '@app/api/limits'

const requireApiUrl = (mode: string) => {
  const url = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL
  if (url && URL.canParse(url)) return
  throw new Error(
    [
      '本番のビルドには、公開したサーバ（apps/api）の URL を VITE_API_URL に入れる必要があります。いまは空か、URL の形ではありません。',
      '例: VITE_API_URL=https://my-app-api.<サブドメイン>.workers.dev pnpm --filter @app/web exec cf deploy',
      '毎回打たないなら apps/web/.env.production に VITE_API_URL=... と書きます。Workers Builds では、ビルド用の変数に足します。',
      '手元の開発（pnpm dev）と、手元でのビルドの確認（pnpm --filter @app/web build:local）には要りません。',
    ].join('\n'),
  )
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production' && !process.env.LOCAL_BUILD) requireApiUrl(mode)
  return {
    server: { port: WEB_PORT, strictPort: true },
    preview: { port: CLOUDFLARE_PREVIEW_PORT, strictPort: true },
    resolve: { tsconfigPaths: true },
    plugins: [tailwindcss(), cloudflare(), tanstackStart(), viteReact()],
  }
})
