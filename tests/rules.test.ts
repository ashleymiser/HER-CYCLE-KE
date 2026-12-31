import { describe, expect, it } from 'vitest'
import en from '@/i18n/en.json'
import sw from '@/i18n/sw.json'
import { isValidName, normalizePhone } from '@/utils/phone'
import { isPinFormat, isWeakPin } from '@/utils/pin'

describe('phone and name', () => {
  it.each(['0712345678', '712345678', '254712345678', '+254 712 345 678'])('accepts %s', (p) =>
    expect(normalizePhone(p)).toBe('+254712345678'))
  it.each(['', '12345', '0812345678', '07123456789'])('rejects "%s"', (p) => expect(normalizePhone(p)).toBeNull())
  it('needs a name of at least 2 characters', () => {
    expect(isValidName(' A ')).toBe(false)
    expect(isValidName('Al')).toBe(true)
  })
})

describe('PIN', () => {
  it('must be 6 digits', () => expect(['12345', '12345a', '482915'].map(isPinFormat)).toEqual([false, false, true]))
  it.each(['111111', '123456', '654321'])('treats %s as weak', (p) => expect(isWeakPin(p)).toBe(true))
})

describe('translations', () => {
  const keys = (o: object, prefix = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [prefix + k]))
  it('English and Kiswahili have the same keys', () => expect(keys(sw).sort()).toEqual(keys(en).sort()))
})
