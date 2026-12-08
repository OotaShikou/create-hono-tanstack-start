import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'my-app-web',
    compatibilityDate: '2026-11-27',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    observability: { enabled: true },
  },
})
