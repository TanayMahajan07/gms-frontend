import React from 'react'

export type BadgeTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate' | 'indigo'

const toneClasses: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
}

const dotClasses: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  slate: 'bg-slate-400',
  indigo: 'bg-indigo-500',
}

export function Badge({
  tone = 'slate',
  dot = false,
  className = '',
  children,
}: {
  tone?: BadgeTone
  dot?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ring-inset ${toneClasses[tone]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotClasses[tone]}`} />}
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = (status || '').toUpperCase()
  switch (normalized) {
    case 'ACTIVE':
    case 'PAID':
      return (
        <Badge tone="emerald" dot>
          {normalized}
        </Badge>
      )
    case 'PARTIAL':
    case 'EXPIRING':
      return (
        <Badge tone="amber" dot>
          {normalized}
        </Badge>
      )
    case 'EXPIRED':
    case 'PENDING':
    case 'UNPAID':
    case 'CANCELLED':
      return (
        <Badge tone="rose" dot>
          {normalized}
        </Badge>
      )
    case 'SUSPENDED':
    case 'REFUNDED':
      return (
        <Badge tone="slate" dot>
          {normalized}
        </Badge>
      )
    default:
      return (
        <Badge tone="sky" dot>
          {normalized || 'UNKNOWN'}
        </Badge>
      )
  }
}

export function ActiveBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge tone="emerald" dot>
      Active
    </Badge>
  ) : (
    <Badge tone="slate" dot>
      Inactive
    </Badge>
  )
}
