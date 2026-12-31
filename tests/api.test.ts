// Calls the route handlers directly against a throwaway local database.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { POST as assess } from '@/app/api/assessments/route'
import { POST as login } from '@/app/api/auth/login/route'
import { POST as logout } from '@/app/api/auth/logout/route'
import { POST as register } from '@/app/api/auth/register/route'
import { GET as me } from '@/app/api/patient/me/route'

const dir = mkdtempSync(join(tmpdir(), 'hercycle-'))

beforeAll(async () => {
  process.env.TURSO_DATABASE_URL = `file:${join(dir, 'test.db')}`
  process.env.TURSO_AUTH_TOKEN = ''
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-123'
  const db = createClient({ url: process.env.TURSO_DATABASE_URL })
  await db.executeMultiple(readFileSync('db/schema.sql', 'utf8'))
  db.close()
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const req = (body?: unknown, cookie = '') =>
  new Request('http://test/api', {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie },
    body: body ? JSON.stringify(body) : undefined,
  })
const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0]
const account = { fullName: 'Test Girl', phoneNumber: '0712345678', pin: '482915' }

describe('accounts and sessions', () => {
  let cookie = ''

  it('rejects a weak PIN', async () =>
    expect((await register(req({ ...account, pin: '123456' }))).status).toBe(400))

  it('registers with an httpOnly cookie, once per number', async () => {
    const res = await register(req(account))
    expect(res.status).toBe(201)
    expect(res.headers.get('set-cookie')).toContain('HttpOnly')
    cookie = cookieOf(res)
    expect((await register(req(account))).status).toBe(409)
  })

  it('rejects empty answers', async () => expect((await assess(req({}, cookie))).status).toBe(400))

  it('cancels old cookies on logout, and lets the user back in', async () => {
    expect((await me(req(undefined, cookie))).status).toBe(200)
    await logout(req({}, cookie))
    expect((await me(req(undefined, cookie))).status).toBe(401)
    const res = await login(req(account))
    expect(res.status).toBe(200)
    expect((await me(req(undefined, cookieOf(res)))).status).toBe(200)
  })

  it('locks the number after 5 wrong PINs', async () => {
    const statuses: number[] = []
    for (let i = 0; i < 6; i++) statuses.push((await login(req({ ...account, pin: '000111' }))).status)
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429])
  })
})
