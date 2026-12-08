import assert from 'node:assert/strict'
import { test } from 'node:test'
import { workersDevSibling } from './workers-dev.mjs'

test('workers.dev の URL からは、同じアカウントの下の別の Worker の URL が決まる', () => {
  assert.equal(
    workersDevSibling('https://one-api.acme.workers.dev', 'two-web'),
    'https://two-web.acme.workers.dev',
  )
  assert.equal(
    workersDevSibling('https://two-api.acme.workers.dev/', 'one-web'),
    'https://one-web.acme.workers.dev',
  )
})

test('workers.dev でない URL・壊れた URL は null（URL を指定してもらう）', () => {
  const refused = [
    'https://api.example.com',
    'https://acme.workers.dev',
    'https://a.b.acme.workers.dev',
    'https://two-api.acme.workers.dev.evil.example',
    'https://two-api.acme.workers.dev@evil.example',
    'http://localhost:8080',
    'not a url',
    '',
    undefined,
  ]
  for (const url of refused) assert.equal(workersDevSibling(url, 'two-web'), null, `${url}`)
})
