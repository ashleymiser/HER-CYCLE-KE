// These record what the scoring does TODAY. It is not clinically approved
// (fix.md items 13 and 14). When the clinician changes a rule, change the test with it.
import { describe, expect, it } from 'vitest'
import { buildAssessmentPayload, scoreAssessment } from '@/utils/scoring'

const none = {
  menarcheYears: '>3', cycleLength: '21-35', periodsLast12: '8+', gone3mo: 'no', acne: 'none',
  excessHair: 'no', scalpThin: 'no', priorHormone: 'none', weightChange: 'no', skinPatches: 'no',
  familyHistory: 'no', toldPCO: 'no', onMedication: 'no',
}
const score = (changes: Partial<typeof none>) => scoreAssessment({ ...none, ...changes })

describe('scoreAssessment', () => {
  it('is low with no signs', () => expect(score({}).tier).toBe('low'))

  it('is high with irregular cycles and excess hair', () =>
    expect(score({ cycleLength: '>45', excessHair: 'yes' }).tier).toBe('high'))

  it('ignores irregular cycles in the first year after menarche', () =>
    expect(score({ menarcheYears: '<1', cycleLength: '>45' }).c1).toBe(false))

  it('counts moderate acne but not mild acne', () => {
    expect(score({ acne: 'mild' }).c2).toBe(false)
    expect(score({ acne: 'moderate' }).c2).toBe(true)
  })

  it('KNOWN ISSUE 13: is high without any androgen sign', () =>
    expect(score({ cycleLength: '>45', toldPCO: 'yes' }).tier).toBe('high'))

  it('KNOWN ISSUE 14: misses few periods 1-3 years after menarche', () =>
    expect(score({ menarcheYears: '1-3', periodsLast12: '1-3', cycleLength: 'varies' }).c1).toBe(false))
})

describe('buildAssessmentPayload', () => {
  it('does not treat "no acne" as acne', () => expect(buildAssessmentPayload(none).hasAcne).toBe(false))
})
