import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { bindings, defineConfig, triggers } from 'cf/config'

const LOCAL_D1_ID = '00000000-0000-4000-8000-000000000000'

const DELETED_USERS_CRON = '0 18 * * *'

const PLATFORM_WORKER = 'my-platform-api'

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
      triggers: [triggers.scheduled({ schedule: DELETED_USERS_CRON })],
      env: {
        DB: bindings.d1({
          name: 'my-app',
          id: isDevelopment ? LOCAL_D1_ID : undefined,
        }),
        PLATFORM_SECRET: bindings.secret(),
        ...(isDevelopment
          ? localSecrets()
          : { PLATFORM: bindings.worker({ worker: PLATFORM_WORKER }) }),
      },
    },
  }
})
