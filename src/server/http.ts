import jwt from 'jsonwebtoken'
import { query, toAssessment } from './db'

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Wraps a route so unexpected errors are logged, never echoed to the client.
export const route = (fn: (req: Request) => Promise<Response>) => async (req: Request) => {
  try {
    return await fn(req)
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status)
    console.error(e)
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
}

export async function readBody(req: Request): Promise<any> {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Invalid request.')
  return body
}

function secret() {
  const s = process.env.JWT_SECRET
  if (!s || s.length < 24) throw new Error('JWT_SECRET must be at least 24 characters')
  return s
}

const DAYS_30 = 60 * 60 * 24 * 30

export const sessionCookie = (value: string, maxAge = DAYS_30) =>
  `hc_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}` +
  (process.env.NODE_ENV === 'production' ? '; Secure' : '')

export function withSession(body: unknown, patient: any, status = 200) {
  const res = json(body, status)
  res.headers.set('Set-Cookie', sessionCookie(jwt.sign({ sub: patient.id, v: patient.session_version }, secret(), { expiresIn: DAYS_30 })))
  return res
}

export async function requirePatient(req: Request) {
  const token = /(?:^|;\s*)hc_session=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1] || ''
  const key = secret()
  let claims: jwt.JwtPayload
  try {
    claims = jwt.verify(token, key) as jwt.JwtPayload
  } catch {
    throw new HttpError(401, '401 unauthorized')
  }
  const patient = (await query('SELECT * FROM patients WHERE id = ?', [claims.sub])).rows[0]
  // Logging out raises session_version, which cancels every older cookie.
  if (!patient || claims.v !== patient.session_version) throw new HttpError(401, '401 unauthorized')
  return patient
}

// Stored in the database so the limit holds across serverless instances.
export async function limit(key: string, max: number) {
  const now = new Date().toISOString()
  const reset = new Date(Date.now() + 15 * 60_000).toISOString()
  const { rows } = await query(
    `INSERT INTO rate_limits (key, hits, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE WHEN rate_limits.reset_at < ?3 THEN 1 ELSE rate_limits.hits + 1 END,
       reset_at = CASE WHEN rate_limits.reset_at < ?3 THEN excluded.reset_at ELSE rate_limits.reset_at END
     RETURNING hits`,
    [key, reset, now]
  )
  if (rows[0].hits > max) throw new HttpError(429, 'Too many attempts. Please wait and try again.')
}

export const clientIp = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'

export function normalizePhone(raw: unknown) {
  const p = String(raw || '').replace(/[\s\-().]/g, '').replace(/^\+/, '')
  const m = /^(?:254|0)?([17]\d{8})$/.exec(p)
  return m ? `+254${m[1]}` : null
}

export const publicUser = (r: any) => ({
  id: r.id,
  fullName: r.full_name,
  phoneNumber: r.phone_number,
  preferredLanguage: r.preferred_language,
})

export const latestAssessment = async (patientId: string) =>
  toAssessment(
    (await query('SELECT * FROM assessments WHERE patient_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1', [patientId]))
      .rows[0]
  )
