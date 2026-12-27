import { query } from '@/server/db'
import {
  clientIp, json, latestAssessment, limit, normalizePhone, publicUser, readBody, route, sign,
} from '@/server/http'

const normName = (s: unknown) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ')

export const POST = route(async (req) => {
  await limit(`login-ip:${clientIp(req)}`, 100)
  const body = await readBody(req)
  const phone = normalizePhone(body.phoneNumber)
  if (!phone) return json({ error: 'Invalid credentials' }, 401)
  await limit(`login:${phone}`, 10)

  const p = (await query('SELECT * FROM patients WHERE phone_number = $1', [phone])).rows[0]
  if (!p || normName(p.full_name) !== normName(body.fullName)) return json({ error: 'Invalid credentials' }, 401)
  return json({ user: publicUser(p), token: sign(p.id), latestAssessment: await latestAssessment(p.id) })
})
