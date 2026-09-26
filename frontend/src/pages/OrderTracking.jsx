import { useState } from 'react'
import { apiGet } from '../api/client'
import Notice from '../components/Notice'

const BASE_STAGES = [
  'Pending',
  'Paid',
  'Shipped',
  'Out for Delivery / Ready',
  'Delivered / Collected',
]

export default function OrderTracking() {
  const [orderId, setOrderId] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function track(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const data = await apiGet(`/orders/${encodeURIComponent(orderId)}/status`)
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-5 py-10">
      <p className="section-kicker">Sprint 3</p>
      <h1 className="page-title">Track your order</h1>
      <p className="page-subtitle">
        Enter an order number to see the current fulfilment stage and the complete status history.
      </p>

      <form onSubmit={track} className="card mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="field-label flex-1">
          Order number
          <input
            className="field"
            type="number"
            min="1"
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            placeholder="e.g. 1"
            required
          />
        </label>
        <button className="btn-primary sm:mb-px" disabled={busy}>
          {busy ? 'Checking…' : 'Track order'}
        </button>
      </form>

      {error && <div className="mt-5"><Notice type="error">{error}</Notice></div>}

      {result && (
        <div className="mt-8 space-y-6">
          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-brand-navy/55">Order #{result.order_id}</p>
                <h2 className="text-2xl font-bold">{result.status}</h2>
              </div>
              <span className="badge-success">Current stage {result.current_stage + 1} of 5</span>
            </div>

            {result.status === 'Failed' && (
              <div className="mt-4">
                <Notice type="warning">Payment failed. The order remains at the first tracking stage until payment succeeds.</Notice>
              </div>
            )}

            <ol className="mt-8 grid gap-3 md:grid-cols-5">
              {BASE_STAGES.map((stage, index) => {
                const reached = index <= result.current_stage && result.status !== 'Failed'
                const current = index === result.current_stage
                return (
                  <li key={stage} className={`rounded-xl border p-4 ${reached ? 'border-brand-rust bg-brand-rust/5' : 'border-brand-navy/10 bg-white/60'}`}>
                    <div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${reached ? 'bg-brand-rust text-white' : 'bg-brand-navy/10 text-brand-navy/45'}`}>
                      {index + 1}
                    </div>
                    <p className="text-sm font-semibold">{stage}</p>
                    {current && <p className="mt-1 text-xs text-brand-rust">Current</p>}
                  </li>
                )
              })}
            </ol>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold">Status history</h2>
            <div className="mt-4 space-y-3">
              {result.history.map((entry, index) => (
                <div key={entry.history_id || `${entry.status}-${index}`} className="flex gap-3 rounded-xl bg-white p-4">
                  <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-rust" />
                  <div>
                    <p className="font-semibold">{entry.status}</p>
                    <p className="text-xs text-brand-navy/50">{new Date(entry.changed_at).toLocaleString()}</p>
                    {entry.note && <p className="mt-1 text-sm text-brand-navy/65">{entry.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
