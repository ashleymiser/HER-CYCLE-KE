import { json, route, sessionCookie } from '@/server/http'

export const POST = route(async () => {
  const res = json({ ok: true })
  res.headers.set('Set-Cookie', sessionCookie('', 0))
  return res
})
