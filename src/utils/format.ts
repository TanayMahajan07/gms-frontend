import type { DurationUnit, PaymentMethod } from '../types'

const CURRENCY_LOCALE_MAP: Record<string, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
}

export function formatCurrency(amount: number | null | undefined, currency = 'INR'): string {
  const num = Number(amount ?? 0)
  const safeCurrency = currency || 'INR'
  const locale = CURRENCY_LOCALE_MAP[safeCurrency] ?? 'en-IN'
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num)
  } catch {
    return `${safeCurrency} ${num.toFixed(2)}`
  }
}

export function formatDate(dateStr: string | null | undefined, dateFormat = 'dd-MM-yyyy'): string {
  if (!dateStr) return '—'
  const isoDate = dateStr.split('T')[0]
  const parts = isoDate.split('-')
  if (parts.length !== 3) return dateStr
  const [yyyy, mm, dd] = parts
  switch (dateFormat) {
    case 'MM-dd-yyyy':
      return `${mm}-${dd}-${yyyy}`
    case 'yyyy-MM-dd':
      return `${yyyy}-${mm}-${dd}`
    case 'dd-MM-yyyy':
    default:
      return `${dd}-${mm}-${yyyy}`
  }
}

export function formatDateTime(dateTimeStr: string | null | undefined, dateFormat = 'dd-MM-yyyy'): string {
  if (!dateTimeStr) return '—'
  const datePart = formatDate(dateTimeStr, dateFormat)
  const timePart = dateTimeStr.includes('T') ? dateTimeStr.split('T')[1]?.slice(0, 5) : ''
  return timePart ? `${datePart} ${timePart}` : datePart
}

export function todayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function firstOfMonthISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}-01`
}

export function daysAgoISO(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function calculateEndDatePreview(
  startDate: string,
  duration: number,
  unit: DurationUnit,
): string {
  if (!startDate || !duration) return ''
  const [y, m, d] = startDate.split('-').map(Number)
  if (!y || !m || !d) return ''
  const date = new Date(y, m - 1, d)
  if (unit === 'DAY') {
    date.setDate(date.getDate() + duration - 1)
  } else if (unit === 'MONTH') {
    date.setMonth(date.getMonth() + duration)
    date.setDate(date.getDate() - 1)
  } else if (unit === 'YEAR') {
    date.setFullYear(date.getFullYear() + duration)
    date.setDate(date.getDate() - 1)
  }
  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function formatDuration(duration: number, unit: DurationUnit): string {
  const label = unit === 'DAY' ? 'Day' : unit === 'MONTH' ? 'Month' : 'Year'
  return `${duration} ${label}${duration === 1 ? '' : 's'}`
}

export function formatPaymentMethod(method: PaymentMethod | string): string {
  switch (method) {
    case 'CASH':
      return 'Cash'
    case 'UPI':
      return 'UPI'
    case 'CARD':
      return 'Card'
    case 'BANK_TRANSFER':
      return 'Bank Transfer'
    case 'OTHER':
      return 'Other'
    default:
      return method
  }
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escape = (val: string | number | null | undefined) => {
    const str = String(val ?? '')
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
