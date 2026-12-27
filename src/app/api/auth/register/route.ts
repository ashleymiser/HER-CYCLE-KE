import { randomUUID } from 'node:crypto'
import { query } from '@/server/db'
import { clientIp, json, limit, normalizePhone, publicUser, readBody, route, sign } from '@/server/http'

export const POST = route(async (req) => {
  await limit(`register:${clientIp(req)}`, 30)
  const body = await readBody(req)
  const name = String(body.fullName || '').trim()
  const phone = normalizePhone(body.phoneNumber)
  if (name.length < 2 || name.length > 100) return json({ error: 'Please enter your name.' }, 400)
  if (!phone) return json({ error: 'Please enter a valid Kenyan phone number.' }, 400)

  const { rows } = await query(
    `INSERT INTO patients (id, full_name, phone_number, preferred_language) VALUES ($1,$2,$3,$4)
     ON CONFLICT (phone_number) DO NOTHING RETURNING *`,
    [randomUUID(), name, phone, body.preferredLanguage === 'sw' ? 'sw' : 'en']
  )
  if (!rows[0]) return json({ error: 'An account with this phone number already exists.' }, 409)
  return json({ user: publicUser(rows[0]), token: sign(rows[0].id) }, 201)
})
