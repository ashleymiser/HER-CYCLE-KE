import { query } from '@/server/db'
import { HttpError, json, requirePatient, route, sessionCookie } from '@/server/http'

export const POST = route(async (req) => {
  try {
    const patient = await requirePatient(req)
    await query('UPDATE patients SET session_version = session_version + 1 WHERE id = ?', [patient.id])
  } catch (e) {
    // Already signed out: just clear the cookie. Real failures still surface.
    if (!(e instanceof HttpError)) throw e
  }
  const res = json({ ok: true })
  res.headers.set('Set-Cookie', sessionCookie('', 0))
  return res
})
