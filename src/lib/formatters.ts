/**
 * Formatadores utilitários para moeda brasileira, datas e documentos.
 */

export function formatCurrencyBRL(centsOrReais: number, isCents = true): string {
  const value = isCents ? centsOrReais / 100 : centsOrReais
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatDateBR(dateString?: string | null): string {
  if (!dateString) return '-'
  const clean = dateString.split('T')[0]
  const parts = clean.split('-')
  if (parts.length === 3 && parts[0].length === 4) {
    const [year, month, day] = parts
    return `${day}/${month}/${year}`
  }
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return date.toLocaleDateString('pt-BR')
}

export function formatDateTimeBR(dateTimeString?: string | null): string {
  if (!dateTimeString) return '-'
  const date = new Date(dateTimeString)
  if (Number.isNaN(date.getTime())) return dateTimeString
  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

export function formatCPF(cpf?: string | null): string {
  if (!cpf) return '-'
  const digits = cpf.replace(/\D/g, '')
  if (digits.length !== 11) return cpf
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

export function formatPhone(phone?: string | null): string {
  if (!phone) return '-'
  const digits = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  if (digits.length === 11) {
    return digits.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  }
  if (digits.length === 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  return phone
}

export function formatKm(km?: number | null): string {
  if (km === null || km === undefined) return '-'
  return new Intl.NumberFormat('pt-BR').format(km) + ' km'
}
