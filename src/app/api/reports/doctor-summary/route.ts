import PDFDocument from 'pdfkit'
import en from '@/i18n/en.json'
import sw from '@/i18n/sw.json'
import { json, latestAssessment, requirePatient, route } from '@/server/http'
import { BINARY_FIELDS, FIELD_VALUES } from '@/utils/fieldConfig'
import { scoreAssessment } from '@/utils/scoring'

const LABELS = {
  en: ['HerCycle Kenya - Doctor Summary', 'Patient', 'Phone', 'Date',
    'This is a screening estimate from self-reported answers, not a diagnosis.'],
  sw: ['HerCycle Kenya - Muhtasari kwa Daktari', 'Mgonjwa', 'Simu', 'Tarehe',
    'Hii ni makadirio ya uchunguzi kutokana na majibu ya mgonjwa, si utambuzi.'],
}

export const GET = route(async (req) => {
  const patient = await requirePatient(req)
  const latest = await latestAssessment(patient.id)
  if (!latest) return json({ error: 'No assessment found yet.' }, 404)

  const lang = new URL(req.url).searchParams.get('lang') === 'sw' ? 'sw' : 'en'
  const d: any = lang === 'sw' ? sw : en
  const [title, who, phone, date, disclaimer] = LABELS[lang]
  const answers = latest.raw_questionnaire_data || {}
  const s = scoreAssessment(answers)

  const doc = new PDFDocument({ size: 'A4', margin: 50 })
  const chunks: Buffer[] = []
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (c) => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject)
  })

  doc.fontSize(18).text(title).moveDown()
  doc.fontSize(11).text(`${who}: ${patient.full_name}`).text(`${phone}: ${patient.phone_number}`)
    .text(`${date}: ${new Date(latest.created_at).toISOString().slice(0, 10)}`).moveDown()
  doc.fontSize(14).text(d.results.tier[s.tier]).moveDown(0.5).fontSize(11)
  for (const c of ['c1', 'c2', 'c3'] as const) doc.text(`${d.results.criteria[c]}: ${s[c] ? d.common.yes : d.common.no}`)
  if (s.medicationCaveat) doc.moveDown().text(d.results.medicationCaveat)
  doc.moveDown()
  for (const field of Object.keys(FIELD_VALUES)) {
    const q = d.assessment.questions[field]
    const v = answers[field]
    if (!v) continue
    doc.fontSize(10).text(q.title).text(`  ${BINARY_FIELDS.has(field) ? d.common[v] : q.options[v]}`).moveDown(0.3)
  }
  doc.moveDown().fontSize(9).fillColor('#555').text(disclaimer)
  doc.end()

  return new Response(new Uint8Array(await done), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="HerCycle_Doctor_Summary.pdf"',
      'Cache-Control': 'no-store',
    },
  })
})
