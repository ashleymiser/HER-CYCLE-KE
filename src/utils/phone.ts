// Accepts 07.., 01.., 2547.. and +2547.. and returns +254 form, or null.
export function normalizePhone(raw: unknown) {
  const p = String(raw || '').replace(/[\s\-().]/g, '').replace(/^\+/, '')
  const m = /^(?:254|0)?([17]\d{8})$/.exec(p)
  return m ? `+254${m[1]}` : null
}

export const isValidName = (name: string) => name.trim().length >= 2 && name.trim().length <= 100
