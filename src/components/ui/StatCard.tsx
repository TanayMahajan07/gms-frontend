import React from 'react'

export type StatTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate'

const iconStyles: Record<StatTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  sky: 'bg-sky-50 text-sky-600 ring-sky-100',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'emerald',
  onClick,
}: {
  label: string
  value: string | number
  hint?: string
  icon: React.ReactNode
  tone?: StatTone
  onClick?: () => void
}) {
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group flex w-full items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition ${
        onClick ? 'hover:border-emerald-200 hover:shadow-md hover:shadow-slate-900/5' : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${iconStyles[tone]}`}
      >
        {icon}
      </div>
    </Wrapper>
  )
}
