export function applyMask(value: string, mask: string, keep: RegExp = /\d/g): string {
  const chars = value.toUpperCase().match(keep) ?? []
  let index = 0
  let output = ''
  for (const character of mask) {
    if (index >= chars.length) break
    output += character === '0' ? chars[index++] : character
  }
  return output
}

export const CPF_MASK = '000.000.000-00'

export function formatPhoneBR(value: string): string {
  const digits = value.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  return applyMask(digits, digits.length > 10 ? '(00) 00000-0000' : '(00) 0000-0000')
}

export function formatPlate(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7)
}
