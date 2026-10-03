// src/pages/AdminPayments.jsx
// Sprint 3 — Yoco transactions vs order records, mismatches flagged for review
import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle, CreditCard, RefreshCw } from 'lucide-react'
import { api } from '../api/client'
import AdminLayout, { Notice } from '../components/AdminLayout'

const EMPTY = { summary: { total_records: 0, reconciled: 0, mismatches: 0 }, records: [] }
const money = (value) => (value == null ? '—' : `R${Number(value).toFixed(2)}`)

export default function AdminPayments() {
  const [data, setData] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [onlyMismatches, setOnlyMismatches] = useState(false)

  // State is only set inside promise callbacks so this is safe to call from an effect
  const fetchPayments = () =>
    api
      .payments()
      .then((result) => setData({ ...EMPTY, ...result }))
      .catch((err) =>
        setNotice({ type: 'error', text: err.message || 'Unable to load payment reconciliation' })
      )
      .finally(() => setLoading(false))

  useEffect(() => {
    fetchPayments()
  }, [])

  const load = async () => {
    setLoading(true)
    await fetchPayments()
  }

  const rows = onlyMismatches ? data.records.filter((r) => r.mismatch) : data.records

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-bold text-gray-900">Payment Tracking</h1>
          <p className="text-sm text-gray-500">
            Reconcile Yoco payment records against orders and review mismatches.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard icon={CreditCard} tone="text-gray-500" label="Records" value={data.summary.total_records} />
        <SummaryCard icon={CheckCircle} tone="text-green-600" label="Reconciled" value={data.summary.reconciled} />
        <SummaryCard icon={AlertTriangle} tone="text-red-600" label="Needs Review" value={data.summary.mismatches} highlight={data.summary.mismatches > 0} />
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-gray-900">Reconciliation Records</h2>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={onlyMismatches} onChange={(e) => setOnlyMismatches(e.target.checked)} />
            Show mismatches only
          </label>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">Loading payments...</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">No payment records available.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs uppercase text-gray-500">
                  <th className="py-3 pr-4">Yoco Reference</th>
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Order Total</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Review</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={`${row.yoco_payment_id}-${row.order_id}-${index}`} className={`border-b border-gray-100 align-top last:border-0 ${row.mismatch ? 'bg-red-50/40' : ''}`}>
                    <td className="py-4 pr-4 font-mono text-xs">{row.yoco_payment_id || '—'}</td>
                    <td className="py-4 pr-4">{row.order_id ? `ORD-${String(row.order_id).padStart(5, '0')}` : 'No order'}</td>
                    <td className="py-4 pr-4">{money(row.payment_amount)}</td>
                    <td className="py-4 pr-4">{money(row.order_amount)}</td>
                    <td className="py-4 pr-4">
                      <span className="rounded border border-gray-200 px-2 py-0.5 text-xs">
                        {row.payment_status || '—'} / {row.order_status || '—'}
                      </span>
                    </td>
                    <td className="py-4">
                      {row.mismatch ? (
                        <div>
                          <span className="mb-2 inline-block rounded bg-red-600 px-2 py-0.5 text-xs font-medium text-white">Mismatch</span>
                          <ul className="space-y-1 text-xs text-red-700">
                            {row.issues.map((issue) => (
                              <li key={issue}>• {issue}</li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Matched</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

function SummaryCard({ icon: Icon, tone, label, value, highlight = false }) {
  return (
    <div className={`flex items-center gap-4 rounded-lg border bg-white p-5 shadow-sm ${highlight ? 'border-red-300' : 'border-gray-200'}`}>
      <Icon className={`h-8 w-8 ${tone}`} />
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}
