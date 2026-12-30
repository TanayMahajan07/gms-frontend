import { Printer, Dumbbell } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { StatusBadge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency, formatDate, formatDateTime, formatPaymentMethod } from '../../utils/format'
import type { PaymentResponse } from '../../types'

export function PaymentReceiptModal({
  payment,
  open,
  onClose,
}: {
  payment: PaymentResponse | null
  open: boolean
  onClose: () => void
}) {
  const { gym, currency, dateFormat } = useAuth()
  if (!payment) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Payment Receipt"
      subtitle={payment.paymentReference}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            leftIcon={<Printer className="h-4 w-4" />}
            onClick={() => window.print()}
          >
            Print Receipt
          </Button>
        </>
      }
    >
      <div id="printable-receipt" className="space-y-5">
        <div className="flex items-start justify-between border-b border-dashed border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {gym?.gymName || 'PulseGMS Fitness'}
              </h3>
              <p className="text-xs text-slate-500">
                {[gym?.address, gym?.city, gym?.state].filter(Boolean).join(', ') || 'Official Payment Receipt'}
              </p>
              {gym?.phone && <p className="text-xs text-slate-500">{gym.phone}</p>}
            </div>
          </div>
          <div className="text-right">
            <StatusBadge status={payment.paymentStatus} />
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500 tabular-nums">
              {payment.paymentReference}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-slate-400">Received From</p>
            <p className="mt-0.5 font-semibold text-slate-900">{payment.memberName}</p>
            <p className="text-slate-500 tabular-nums">{payment.memberCode}</p>
          </div>
          <div className="text-right">
            <p className="text-slate-400">Payment Date</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatDate(payment.paymentDate, dateFormat)}
            </p>
            <p className="text-slate-500">{formatPaymentMethod(payment.paymentMethod)}</p>
          </div>
          <div>
            <p className="text-slate-400">Membership Code</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {payment.membershipCode}
            </p>
          </div>
          <div className="text-right">
            <p className="text-slate-400">Transaction Reference</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {payment.transactionReference || '—'}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-600">Amount Paid (This Receipt)</span>
            <span className="text-xl font-bold text-emerald-700 tabular-nums">
              {formatCurrency(payment.amount, currency)}
            </span>
          </div>
          {payment.amountDue !== null && (
            <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Membership Total Fee</span>
                <span className="font-medium text-slate-700 tabular-nums">
                  {formatCurrency(payment.amountDue, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Total Paid To Date</span>
                <span className="font-medium text-emerald-700 tabular-nums">
                  {formatCurrency(payment.amountPaid, currency)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-slate-800">
                <span>Remaining Balance</span>
                <span
                  className={`tabular-nums ${
                    (payment.balance ?? 0) > 0 ? 'text-amber-600' : 'text-emerald-700'
                  }`}
                >
                  {formatCurrency(payment.balance, currency)}
                </span>
              </div>
            </div>
          )}
        </div>

        {payment.remarks && (
          <div className="text-xs">
            <p className="text-slate-400">Remarks</p>
            <p className="mt-0.5 text-slate-700">{payment.remarks}</p>
          </div>
        )}

        <p className="border-t border-dashed border-slate-200 pt-3 text-center text-[11px] text-slate-400 tabular-nums">
          Generated on {formatDateTime(payment.createdAt, dateFormat)} • Thank you for training with us!
        </p>
      </div>
    </Modal>
  )
}
