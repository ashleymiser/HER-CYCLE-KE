import { json, requirePatient, route } from '@/server/http'

// Placeholder until a real doctor directory exists
export const GET = route(async (req) => {
  await requirePatient(req)
  return json({ gynecologists: [] })
})
