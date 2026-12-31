export type Answers = Record<string, string>

export type User = {
  id: string
  fullName: string
  phoneNumber: string
  preferredLanguage: string
  latestAssessment?: Assessment | null
}

export type Assessment = { created_at: string; raw_questionnaire_data: Answers }
