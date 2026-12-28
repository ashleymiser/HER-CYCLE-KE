import { randomUUID } from 'node:crypto'
import { query, toAssessment } from '@/server/db'
import { json, readBody, requirePatient, route } from '@/server/http'
import { FIELD_VALUES } from '@/utils/fieldConfig'
import { buildAssessmentPayload } from '@/utils/scoring'

export const POST = route(async (req) => {
  const patient = await requirePatient(req)
  const raw = (await readBody(req)).rawQuestionnaireData
  const answers: any = {}
  for (const [field, allowed] of Object.entries(FIELD_VALUES)) {
    if (!allowed.includes(raw?.[field])) return json({ error: 'Incomplete or invalid answers.' }, 400)
    answers[field] = raw[field]
  }
  // Derived here: the client's own booleans are not trusted.
  const d = buildAssessmentPayload(answers)
  const { rows } = await query(
    `INSERT INTO assessments (id, patient_id, cycle_regularity, cycle_length_days, has_acne, has_hirsutism,
       has_alopecia, has_metabolic_disorder, has_family_history_pcos, raw_questionnaire_data)
     VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING *`,
    [randomUUID(), patient.id, d.cycleRegularity, d.cycleLengthDays, d.hasAcne, d.hasHirsutism,
      d.hasAlopecia, d.hasMetabolicDisorder, d.hasFamilyHistoryPcos, JSON.stringify(answers)]
  )
  return json({ assessment: toAssessment(rows[0]) }, 201)
})
