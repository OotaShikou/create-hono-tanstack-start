import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool, type PoolConfig } from 'pg'
import { relations } from './relations'

export { relations }

export const AUTH_DB_PROVIDER = 'pg'

export const connect = (config: PoolConfig) => {
  const client = new Pool(config)
  client.on('error', (error) => console.error(error.message))
  return drizzle({ client, relations })
}

export type Db = ReturnType<typeof connect>
