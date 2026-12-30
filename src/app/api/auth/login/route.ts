import { query } from '@/server/db'
import { clientIp, json, latestAssessment, limit, normalizePhone, publicUser, readBody, route, withSession } from '@/server/http'
import { verifyPin } from '@/server/pin'
import { isPinFormat } from '@/utils/pin'

export const POST = route(async (req) => {
  await limit(`login-ip:${clientIp(req)}`, 100)
  const body = await readBody(req)
  const phone = normalizePhone(body.phoneNumber)
  const pin = String(body.pin || '')
  if (!phone || !isPinFormat(pin)) return json({ error: 'Invalid credentials' }, 401)
  await limit(`login:${phone}`, 5)

  const p = (await query('SELECT * FROM patients WHERE phone_number = ?', [phone])).rows[0]
  if (p && !p.pin_hash) return json({ error: 'PIN not set up', code: 'pin_not_set' }, 403)
  if (!p || !verifyPin(pin, p.pin_hash)) return json({ error: 'Invalid credentials' }, 401)

  // A correct PIN clears the failed-attempt count.
  await query('DELETE FROM rate_limits WHERE key = ?', [`login:${phone}`])
  return withSession({ user: publicUser(p), latestAssessment: await latestAssessment(p.id) }, p.id)
})
