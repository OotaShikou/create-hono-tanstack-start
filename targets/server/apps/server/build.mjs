import { cpSync, rmSync } from 'node:fs'
import { build } from 'esbuild'

const WEB_CLIENT = '../web/dist/client'

export const bundle = async ({ target, entry, external = [], assets = {} }) => {
  const outdir = `dist/${target}`
  rmSync(outdir, { recursive: true, force: true })
  await build({
    entryPoints: [entry].flat(),
    outdir,
    outExtension: { '.js': '.mjs' },
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node26',
    external,
    define: { 'process.env.NODE_ENV': '"production"' },
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
    logLevel: 'info',
  })
  cpSync(WEB_CLIENT, `${outdir}/client`, { recursive: true })
  for (const [from, to] of Object.entries(assets))
    cpSync(from, `${outdir}/${to}`, { recursive: true })
}
