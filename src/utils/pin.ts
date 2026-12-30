const SEQUENCES = '01234567890 09876543210'

export const isPinFormat = (pin: string) => /^\d{6}$/.test(pin)

export const isWeakPin = (pin: string) => /^(\d)\1{5}$/.test(pin) || SEQUENCES.includes(pin)
