import { json, latestAssessment, publicUser, requirePatient, route } from '@/server/http'

export const GET = route(async (req) => {
  const p = await requirePatient(req)
  return json({ user: publicUser(p), latestAssessment: await latestAssessment(p.id) })
})
