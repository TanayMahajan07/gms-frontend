import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  UserPlus,
  Users,
  Eye,
  Pencil,
  Power,
  Phone,
  Mail,
  Hash,
} from 'lucide-react'
import { memberApi } from '../api/memberApi'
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
import { SkeletonRows } from '../components/ui/Spinner'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { MemberFormModal } from '../components/members/MemberFormModal'
import { MemberDetailModal } from '../components/members/MemberDetailModal'
import { formatDate, getInitials } from '../utils/format'
import type { MemberResponse, PageResponse } from '../types'

const PAGE_SIZE = 10

export function MembersPage() {
  const { dateFormat } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [pageData, setPageData] = useState<PageResponse<MemberResponse> | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'true' | 'false'>('ALL')
  const [page, setPage] = useState(0)

  const [codeLookup, setCodeLookup] = useState('')
  const [lookingUp, setLookingUp] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<MemberResponse | null>(null)
  const [viewingMember, setViewingMember] = useState<MemberResponse | null>(null)
  const [toggleTarget, setToggleTarget] = useState<MemberResponse | null>(null)
  const [toggling, setToggling] = useState(false)

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingMember(null)
      setFormOpen(true)
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 300)
    return () => window.clearTimeout(t)
  }, [search])

  const loadMembers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await memberApi.search({
        search: debouncedSearch || undefined,
        active: activeFilter === 'ALL' ? undefined : activeFilter === 'true',
        page,
        size: PAGE_SIZE,
        sort: 'id,desc',
      })
      setPageData(res)
    } catch (err) {
      toast.error('Failed to load members', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, activeFilter, page, toast])

  useEffect(() => {
    void loadMembers()
  }, [loadMembers])

  const handleCodeLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!codeLookup.trim()) return
    setLookingUp(true)
    try {
      const member = await memberApi.getByCode(codeLookup.trim())
      setViewingMember(member)
      setCodeLookup('')
    } catch (err) {
      toast.error('Member not found', getErrorMessage(err))
    } finally {
      setLookingUp(false)
    }
  }

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return
    setToggling(true)
    try {
      const nextActive = !toggleTarget.active
      await memberApi.updateStatus(toggleTarget.id, nextActive)
      toast.success(
        nextActive ? 'Member activated' : 'Member deactivated',
        `${toggleTarget.firstName} ${toggleTarget.lastName}`,
      )
      setToggleTarget(null)
      void loadMembers()
    } catch (err) {
      toast.error('Status update failed', getErrorMessage(err))
    } finally {
      setToggling(false)
    }
  }

  const members = pageData?.content ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        subtitle="Register, search, edit, and manage all gym members."
        actions={
          <Button
            leftIcon={<UserPlus className="h-4 w-4" />}
            onClick={() => {
              setEditingMember(null)
              setFormOpen(true)
            }}
          >
            Add Member
          </Button>
        }
      />

      <Card>
        {/* Filter bar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by name, code, mobile or email..."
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
                  { label: 'All Statuses', value: 'ALL' },
                  { label: 'Active Only', value: 'true' },
                  { label: 'Inactive Only', value: 'false' },
                ]}
              />
            </div>
          </div>

          <form onSubmit={handleCodeLookup} className="flex items-center gap-2">
            <div className="relative">
              <Hash className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={codeLookup}
                onChange={(e) => setCodeLookup(e.target.value)}
                placeholder="Exact code lookup..."
                className="h-9.5 w-44 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
              />
            </div>
            <Button type="submit" variant="outline" size="md" loading={lookingUp}>
              Lookup
            </Button>
          </form>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3">City</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows rows={6} cols={6} />
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={<Users className="h-6 w-6" />}
                      title="No members found"
                      description={
                        debouncedSearch || activeFilter !== 'ALL'
                          ? 'Try adjusting your search or filter.'
                          : 'Start by registering your first gym member.'
                      }
                      action={
                        !debouncedSearch &&
                        activeFilter === 'ALL' && (
                          <Button
                            leftIcon={<UserPlus className="h-4 w-4" />}
                            onClick={() => {
                              setEditingMember(null)
                              setFormOpen(true)
                            }}
                          >
                            Register First Member
                          </Button>
                        )
                      }
                    />
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const fullName = `${m.firstName} ${m.lastName}`.trim()
                  return (
                    <tr key={m.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {m.profilePhoto ? (
                            <img
                              src={m.profilePhoto}
                              alt={fullName}
                              className="h-9 w-9 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/60">
                              {getInitials(fullName)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setViewingMember(m)}
                              className="truncate text-left font-semibold text-slate-900 transition hover:text-emerald-700 hover:underline"
                            >
                              {fullName}
                            </button>
                            <p className="text-xs text-slate-500 tabular-nums">{m.memberCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="space-y-0.5 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span className="tabular-nums">{m.mobile || '—'}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3 w-3 text-slate-400" />
                            <span className="truncate max-w-[180px]">{m.email || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{m.city || '—'}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                        {formatDate(m.joiningDate, dateFormat)}
                      </td>
                      <td className="px-5 py-3.5">
                        <ActiveBadge active={m.active} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingMember(m)}
                            title="View profile"
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMember(m)
                              setFormOpen(true)
                            }}
                            title="Edit member"
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToggleTarget(m)}
                            title={m.active ? 'Deactivate member' : 'Activate member'}
                            className={`rounded-lg p-1.5 transition ${
                              m.active
                                ? 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                                : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'
                            }`}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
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

      <MemberFormModal
        open={formOpen}
        member={editingMember}
        onClose={() => setFormOpen(false)}
        onSaved={() => void loadMembers()}
      />

      <MemberDetailModal
        open={Boolean(viewingMember)}
        member={viewingMember}
        onClose={() => setViewingMember(null)}
        onEdit={(member) => {
          setEditingMember(member)
          setFormOpen(true)
        }}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.active ? 'Deactivate Member?' : 'Activate Member?'}
        message={
          toggleTarget?.active
            ? `Are you sure you want to deactivate ${toggleTarget.firstName} ${toggleTarget.lastName}? Inactive members cannot be assigned new memberships.`
            : `Reactivate ${toggleTarget?.firstName} ${toggleTarget?.lastName} so they can be enrolled in memberships again?`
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
