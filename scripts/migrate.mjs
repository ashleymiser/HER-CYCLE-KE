import { readFileSync } from 'node:fs'
import { createClient } from '@libsql/client'

const url = process.env.TURSO_DATABASE_URL
if (!url) throw new Error('Set TURSO_DATABASE_URL in .env.local')
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
await client.executeMultiple(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
client.close()
console.log('Database is up to date.')
