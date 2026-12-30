import { readFileSync } from 'node:fs'
import { createClient } from '@libsql/client'

const url = process.env.TURSO_DATABASE_URL
if (!url) throw new Error('Set TURSO_DATABASE_URL in .env.local')
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
await client.executeMultiple(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
const { rows } = await client.execute('PRAGMA table_info(patients)')
if (!rows.some((c) => c.name === 'pin_hash')) await client.execute('ALTER TABLE patients ADD COLUMN pin_hash TEXT')
if (!rows.some((c) => c.name === 'session_version'))
  await client.execute('ALTER TABLE patients ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0')
client.close()
console.log('Database is up to date.')
