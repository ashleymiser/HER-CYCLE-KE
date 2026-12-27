import { readFileSync } from 'node:fs'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) throw new Error('Set DATABASE_URL in .env.local')
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url)
const client = new pg.Client({ connectionString: url, ssl: local ? false : { ca: process.env.DATABASE_CA } })
await client.connect()
await client.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
await client.end()
console.log('Database is up to date.')
