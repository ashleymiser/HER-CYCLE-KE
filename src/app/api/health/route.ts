import { query } from '@/server/db'
import { json, route } from '@/server/http'

export const dynamic = 'force-dynamic'

export const GET = route(async () => {
  await query('SELECT 1')
  return json({ ok: true })
})
