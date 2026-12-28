import { createClient, type Client, type InValue } from '@libsql/client'

let client: Client

export async function query(sql: string, args: InValue[] = []) {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL
    if (!url) throw new Error('TURSO_DATABASE_URL is not set')
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  }
  const { rows } = await client.execute({ sql, args })
  return { rows: rows.map((r) => ({ ...r }) as any) }
}

// SQLite has no JSON column type, so the answers are stored as text.
export const toAssessment = (row: any) =>
  row ? { ...row, raw_questionnaire_data: JSON.parse(row.raw_questionnaire_data) } : null
