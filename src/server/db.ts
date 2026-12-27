import { Pool } from 'pg'

let pool: Pool

export function query(text: string, values: unknown[] = []) {
  if (!pool) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is not set')
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url)
    // Certificates are verified. Set DATABASE_CA if your provider uses its own.
    pool = new Pool({ connectionString: url, max: 2, ssl: local ? false : { ca: process.env.DATABASE_CA } })
  }
  return pool.query(text, values)
}
