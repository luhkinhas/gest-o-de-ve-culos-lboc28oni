export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format((Number.isFinite(cents) ? cents : 0) / 100)
}

export function parseCurrencyToCents(value: string): number {
  const normalized = value.trim().replace(/\./g, '').replace(',', '.')
  const amount = Number(normalized)
  return Number.isFinite(amount) ? Math.round(amount * 100) : Number.NaN
}

export function formatDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '—'
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function formatDateTime(value: string): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function todayIso(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

export function addDaysIso(value: string, days: number): string {
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return date.toISOString().slice(0, 10)
}

export function startOfWeekIso(value = todayIso()): string {
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const dayOfWeek = date.getUTCDay()
  date.setUTCDate(date.getUTCDate() - ((dayOfWeek + 6) % 7))
  return date.toISOString().slice(0, 10)
}

export function monthKey(value: string): string {
  return value.slice(0, 7)
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const text = new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  )
  return text.replace('.', '').replace(/^./, (char) => char.toUpperCase())
}

export function vehicleLabel(vehicle?: { brand: string; model: string; plate: string }): string {
  return vehicle ? `${vehicle.brand} ${vehicle.model} · ${vehicle.plate}` : 'Veículo não informado'
}
