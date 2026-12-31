import { randomUUID } from 'node:crypto'
import { query } from '@/server/db'
import { hashPin } from '@/server/pin'
import { isValidName } from '@/utils/phone'
import { isPinFormat, isWeakPin } from '@/utils/pin'
import { clientIp, json, limit, normalizePhone, publicUser, readBody, route, withSession } from '@/server/http'

export const POST = route(async (req) => {
  await limit(`register:${clientIp(req)}`, 30)
  const body = await readBody(req)
  const name = String(body.fullName || '').trim()
  const phone = normalizePhone(body.phoneNumber)
  if (!isValidName(name)) return json({ error: 'Please enter your name.' }, 400)
  if (!phone) return json({ error: 'Please enter a valid Kenyan phone number.' }, 400)

  const pin = String(body.pin || '')
  if (!isPinFormat(pin) || isWeakPin(pin)) return json({ error: 'Choose a 6-digit PIN that is hard to guess.' }, 400)

  const { rows } = await query(
    `INSERT INTO patients (id, full_name, phone_number, preferred_language, pin_hash) VALUES (?,?,?,?,?)
     ON CONFLICT (phone_number) DO NOTHING RETURNING *`,
    [randomUUID(), name, phone, body.preferredLanguage === 'sw' ? 'sw' : 'en', hashPin(pin)]
  )
  if (!rows[0]) return json({ error: 'An account with this phone number already exists.' }, 409)
  return withSession({ user: publicUser(rows[0]) }, rows[0], 201)
})
