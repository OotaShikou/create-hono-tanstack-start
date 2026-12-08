import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { bindings, defineConfig } from 'cf/config'

const LOCAL_VARS = join(import.meta.dirname, '.dev.vars')

const localSecrets = () =>
  Object.fromEntries(
    Object.keys(existsSync(LOCAL_VARS) ? parseEnv(readFileSync(LOCAL_VARS, 'utf8')) : {}).map(
      (name) => [name, bindings.secret()],
    ),
  )

export default defineConfig(({ mode }) => {
  const isDevelopment = mode === 'development'
  return {
    worker: {
      name: 'my-app-api',
      compatibilityDate: '2026-11-27',
      compatibilityFlags: ['nodejs_compat'],
      entrypoint: 'src/worker.ts',
      observability: { enabled: true },
      env: {
        HYPERDRIVE: bindings.hyperdrive({
          id: process.env.HYPERDRIVE_ID ?? '',
          dev: { connectionString: isDevelopment ? process.env.DATABASE_URL : undefined },
        }),
        BETTER_AUTH_SECRET: bindings.secret(),
        ...(isDevelopment && localSecrets()),
      },
    },
  }
})
