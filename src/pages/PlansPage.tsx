import { useCallback, useEffect, useState } from 'react'
import { Plus, Layers, Pencil, Power, Clock, LayoutGrid, List } from 'lucide-react'
import { planApi } from '../api/planApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { ActiveBadge } from '../components/ui/Badge'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { SkeletonRows } from '../components/ui/Spinner'
import { PlanFormModal } from '../components/plans/PlanFormModal'
import { formatCurrency, formatDuration } from '../utils/format'
import type { PageResponse, PlanResponse } from '../types'

const PAGE_SIZE = 12

export function PlansPage() {
  const { currency } = useAuth()
  const toast = useToast()

  const [pageData, setPageData] = useState<PageResponse<PlanResponse> | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'true' | 'false'>('ALL')
  const [page, setPage] = useState(0)
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')

  const [formOpen, setFormOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<PlanResponse | null>(null)
  const [toggleTarget, setToggleTarget] = useState<PlanResponse | null>(null)
  const [toggling, setToggling] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 300)
    return () => window.clearTimeout(t)
  }, [search])

  const loadPlans = useCallback(async () => {
    setLoading(true)
    try {
      const res = await planApi.search({
        search: debouncedSearch || undefined,
        active: activeFilter === 'ALL' ? undefined : activeFilter === 'true',
        page,
        size: PAGE_SIZE,
        sort: 'id,desc',
      })
      setPageData(res)
    } catch (err) {
      toast.error('Failed to load plans', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, activeFilter, page, toast])

  useEffect(() => {
    void loadPlans()
  }, [loadPlans])

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return
    setToggling(true)
    try {
      await planApi.updateStatus(toggleTarget.id, !toggleTarget.active)
      toast.success(
        toggleTarget.active ? 'Plan deactivated' : 'Plan activated',
        toggleTarget.planName,
      )
      setToggleTarget(null)
      void loadPlans()
    } catch (err) {
      toast.error('Status update failed', getErrorMessage(err))
    } finally {
      setToggling(false)
    }
  }

  const plans = pageData?.content ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membership Plans"
        subtitle="Configure pricing tiers, billing durations, and plan availability."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingPlan(null)
              setFormOpen(true)
            }}
          >
            Create Plan
          </Button>
        }
      />

      {/* Filter toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search plans by name..."
              className="w-full sm:max-w-xs"
            />
            <div className="w-full sm:w-40">
              <Select
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value as 'ALL' | 'true' | 'false')
                  setPage(0)
                }}
                options={[
                  { label: 'All Plans', value: 'ALL' },
                  { label: 'Active Only', value: 'true' },
                  { label: 'Inactive Only', value: 'false' },
                ]}
              />
            </div>
          </div>

          <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-md p-1.5 transition ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      {viewMode === 'grid' ? (
        loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="p-6">
                <div className="h-5 w-1/2 animate-pulse rounded bg-slate-100" />
                <div className="mt-4 h-8 w-1/3 animate-pulse rounded bg-slate-100" />
                <div className="mt-4 h-12 w-full animate-pulse rounded bg-slate-100" />
              </Card>
            ))}
          </div>
        ) : plans.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No membership plans found"
              description="Create plans like Monthly, Quarterly, or Annual to start enrolling members."
              action={
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setEditingPlan(null)
                    setFormOpen(true)
                  }}
                >
                  Create First Plan
                </Button>
              }
            />
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {plans.map((plan) => (
                <Card
                  key={plan.id}
                  className={`flex flex-col p-5 transition hover:border-emerald-200 hover:shadow-md hover:shadow-slate-900/5 ${
                    !plan.active ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {plan.planName}
                      </h3>
                      <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{formatDuration(plan.duration, plan.durationUnit)}</span>
                      </div>
                    </div>
                    <ActiveBadge active={plan.active} />
                  </div>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                      {formatCurrency(plan.price, currency)}
                    </span>
                    <span className="text-xs text-slate-400">
                      / {formatDuration(plan.duration, plan.durationUnit).toLowerCase()}
                    </span>
                  </div>

                  <p className="mt-3 flex-1 text-xs leading-relaxed text-slate-500">
                    {plan.description || 'No description provided for this plan.'}
                  </p>

                  <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setEditingPlan(plan)
                        setFormOpen(true)
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setToggleTarget(plan)}
                      leftIcon={<Power className="h-3.5 w-3.5" />}
                      className={
                        plan.active
                          ? 'text-rose-600 hover:bg-rose-50 hover:text-rose-700'
                          : 'text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700'
                      }
                    >
                      {plan.active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            {pageData && pageData.totalPages > 1 && (
              <Card>
                <Pagination
                  page={pageData.number}
                  totalPages={pageData.totalPages}
                  totalElements={pageData.totalElements}
                  size={pageData.size}
                  onPageChange={setPage}
                />
              </Card>
            )}
          </>
        )
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Plan Name</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <SkeletonRows rows={5} cols={6} />
                ) : plans.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={<Layers className="h-6 w-6" />}
                        title="No plans found"
                      />
                    </td>
                  </tr>
                ) : (
                  plans.map((plan) => (
                    <tr key={plan.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{plan.planName}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {formatDuration(plan.duration, plan.durationUnit)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(plan.price, currency)}
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-xs text-slate-500">
                        {plan.description || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <ActiveBadge active={plan.active} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlan(plan)
                              setFormOpen(true)
                            }}
                            title="Edit plan"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToggleTarget(plan)}
                            title={plan.active ? 'Deactivate' : 'Activate'}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {pageData && (
            <Pagination
              page={pageData.number}
              totalPages={pageData.totalPages}
              totalElements={pageData.totalElements}
              size={pageData.size}
              onPageChange={setPage}
            />
          )}
        </Card>
      )}

      <PlanFormModal
        open={formOpen}
        plan={editingPlan}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadPlans()}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.active ? 'Deactivate Plan?' : 'Activate Plan?'}
        message={
          toggleTarget?.active
            ? `Deactivating "${toggleTarget.planName}" hides it from new enrollments and renewals.`
            : `Activate "${toggleTarget?.planName}" so members can enroll in it again?`
        }
        confirmLabel={toggleTarget?.active ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.active ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleConfirmToggle}
        onClose={() => setToggleTarget(null)}
      />
    </div>
  )
}
