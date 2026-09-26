import { useCallback, useEffect, useState } from 'react'
import { adminRequest, apiPost, getAdminToken, setAdminToken } from '../api/client'
import Notice from '../components/Notice'
import { whatsappUrl } from '../utils/whatsapp'

const STATUS_TRANSITIONS = {
  Pending: ['Paid', 'Failed'],
  Failed: ['Pending'],
  Paid: ['Shipped'],
  Shipped: ['Out for Delivery', 'Ready'],
  'Out for Delivery': ['Delivered'],
  Ready: ['Collected'],
  Delivered: [],
  Collected: [],
}

function money(value) {
  return `R ${Number(value || 0).toFixed(2)}`
}

function QuotesPanel() {
  const [quotes, setQuotes] = useState([])
  const [prices, setPrices] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await adminRequest('/admin/quotes')
      setQuotes(data.quotes || [])
      setPrices(
        Object.fromEntries(
          (data.quotes || []).map((quote) => [quote.quote_id, quote.admin_price || '']),
        ),
      )
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function savePrice(quoteId) {
    setError('')
    setMessage('')
    try {
      await adminRequest(`/admin/quotes/${quoteId}/price`, {
        method: 'PATCH',
        body: JSON.stringify({ admin_price: prices[quoteId] }),
      })
      setMessage(`Quote #${quoteId} price saved.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function markSentAndOpen(quote) {
    setError('')
    setMessage('')
    const popup = window.open('', '_blank')
    try {
      await adminRequest(`/admin/quotes/${quote.quote_id}/sent`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      })

      const body = `KZN Fasteners & Fabrics quote #${quote.quote_id}\nFinal quoted price: ${money(quote.admin_price)}\nPlease contact us if you would like to proceed.`
      let url
      if (quote.contact.includes('@')) {
        url = `mailto:${quote.contact}?subject=${encodeURIComponent(`KZN Fasteners quote #${quote.quote_id}`)}&body=${encodeURIComponent(body)}`
      } else {
        url = whatsappUrl(quote.contact, body)
      }

      if (popup) popup.location.href = url
      else window.location.href = url
      setMessage(`Quote #${quote.quote_id} marked as sent.`)
      await load()
    } catch (err) {
      if (popup) popup.close()
      setError(err.message)
    }
  }

  async function convert(quoteId) {
    setError('')
    setMessage('')
    try {
      const data = await adminRequest(`/admin/quotes/${quoteId}/convert`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
      setMessage(`Quote #${quoteId} converted to order #${data.order.order_id}.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Incoming quotes</h2>
        <p className="mt-1 text-sm text-brand-navy/60">Newest first. Assign a price, send it, then convert accepted quotes into live orders.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {message && <Notice type="success">{message}</Notice>}

      {quotes.length === 0 ? (
        <Notice>No quote requests yet. Submit one from the customer quote page.</Notice>
      ) : (
        quotes.map((quote) => (
          <article key={quote.quote_id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold">Quote #{quote.quote_id} · {quote.name}</h3>
                  <span className="badge-neutral">{quote.status}</span>
                  <span className="badge-neutral">{quote.submission_channel}</span>
                </div>
                <p className="mt-1 text-sm text-brand-navy/55">{quote.contact} · {new Date(quote.created_at).toLocaleString()}</p>
              </div>
              {quote.ConvertedOrder && (
                <a href={`#/track`} className="text-sm font-semibold text-brand-rust">Order #{quote.ConvertedOrder.order_id}</a>
              )}
            </div>

            <div className="mt-4 rounded-xl bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-navy/45">Products</p>
              <ul className="mt-2 space-y-1 text-sm">
                {(quote.QuoteItems || []).map((item) => (
                  <li key={item.quote_item_id} className="flex justify-between gap-4">
                    <span>{item.Product?.name || `Product ${item.product_id}`}</span>
                    <span className="font-semibold">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
              {quote.message && <p className="mt-3 border-t border-brand-navy/10 pt-3 text-sm text-brand-navy/65">{quote.message}</p>}
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-[180px_auto] md:items-end">
              <label className="field-label">
                Final quote price (ZAR)
                <input
                  className="field"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={prices[quote.quote_id] ?? ''}
                  disabled={quote.status === 'Converted'}
                  onChange={(event) => setPrices({ ...prices, [quote.quote_id]: event.target.value })}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary" disabled={quote.status === 'Converted'} onClick={() => savePrice(quote.quote_id)}>Save price</button>
                <button className="btn-secondary" disabled={!quote.admin_price || quote.status === 'Converted'} onClick={() => markSentAndOpen(quote)}>Send via {quote.contact.includes('@') ? 'email' : 'WhatsApp'}</button>
                <button className="btn-primary" disabled={!quote.admin_price || quote.status === 'Converted'} onClick={() => convert(quote.quote_id)}>Convert to order</button>
              </div>
            </div>
          </article>
        ))
      )}
    </div>
  )
}

function InventoryPanel() {
  const [products, setProducts] = useState([])
  const [edits, setEdits] = useState({})
  const [audits, setAudits] = useState({})
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await adminRequest('/admin/inventory')
      setProducts(data.products || [])
      setEdits(
        Object.fromEntries(
          (data.products || []).map((product) => [product.product_id, { stock_quantity: product.stock_quantity, reason: '' }]),
        ),
      )
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function save(product) {
    setError('')
    setMessage('')
    try {
      await adminRequest(`/admin/inventory/${product.product_id}`, {
        method: 'PATCH',
        body: JSON.stringify(edits[product.product_id]),
      })
      setMessage(`${product.name} stock updated. Refresh the catalogue to see the same quantity.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function loadAudit(productId) {
    try {
      const data = await adminRequest(`/admin/inventory/${productId}/audit`)
      setAudits({ ...audits, [productId]: data.adjustments || [] })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Inventory management</h2>
        <p className="mt-1 text-sm text-brand-navy/60">Manual adjustments are admin-only and every change records the admin ID and timestamp.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {message && <Notice type="success">{message}</Notice>}

      <div className="grid gap-4 lg:grid-cols-2">
        {products.map((product) => (
          <article key={product.product_id} className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-rust">{product.Category?.name}</p>
                <h3 className="mt-1 font-semibold">{product.name}</h3>
              </div>
              <span className={Number(product.stock_quantity) === 0 ? 'badge-danger' : 'badge-success'}>
                {Number(product.stock_quantity) === 0 ? 'ZERO STOCK' : `${product.stock_quantity} in stock`}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-[120px_1fr]">
              <label className="field-label">
                New stock
                <input
                  className="field"
                  type="number"
                  min="0"
                  step="1"
                  value={edits[product.product_id]?.stock_quantity ?? product.stock_quantity}
                  onChange={(event) => setEdits({ ...edits, [product.product_id]: { ...edits[product.product_id], stock_quantity: event.target.value } })}
                />
              </label>
              <label className="field-label">
                Reason
                <input
                  className="field"
                  placeholder="e.g. New shipment received"
                  value={edits[product.product_id]?.reason || ''}
                  onChange={(event) => setEdits({ ...edits, [product.product_id]: { ...edits[product.product_id], reason: event.target.value } })}
                />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => save(product)}>Update stock</button>
              <button className="btn-secondary" onClick={() => loadAudit(product.product_id)}>View audit log</button>
            </div>

            {audits[product.product_id] && (
              <div className="mt-4 space-y-2 border-t border-brand-navy/10 pt-4">
                {audits[product.product_id].length === 0 ? (
                  <p className="text-sm text-brand-navy/55">No manual adjustments recorded yet.</p>
                ) : audits[product.product_id].map((entry) => (
                  <div key={entry.adjustment_id} className="rounded-lg bg-white p-3 text-sm">
                    <p className="font-semibold">{entry.old_quantity} → {entry.new_quantity} ({entry.change_amount >= 0 ? '+' : ''}{entry.change_amount})</p>
                    <p className="text-brand-navy/55">{entry.reason}</p>
                    <p className="mt-1 text-xs text-brand-navy/45">Admin #{entry.admin_id} · {new Date(entry.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}

function PaymentsPanel() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    adminRequest('/admin/payments/reconciliation')
      .then(setData)
      .catch((err) => setError(err.message))
  }, [])

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Payment reconciliation</h2>
        <p className="mt-1 text-sm text-brand-navy/60">Compares stored Yoco transaction records against orders and flags differences for review.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="card"><p className="text-sm text-brand-navy/55">Records</p><p className="mt-1 text-3xl font-bold">{data.summary.total_records}</p></div>
            <div className="card"><p className="text-sm text-brand-navy/55">Reconciled</p><p className="mt-1 text-3xl font-bold text-emerald-700">{data.summary.reconciled}</p></div>
            <div className="card"><p className="text-sm text-brand-navy/55">Needs review</p><p className="mt-1 text-3xl font-bold text-red-700">{data.summary.mismatches}</p></div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-brand-navy/10 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-brand-navy text-white">
                <tr>
                  <th className="px-4 py-3">Payment</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Payment amount</th><th className="px-4 py-3">Order amount</th><th className="px-4 py-3">Result</th>
                </tr>
              </thead>
              <tbody>
                {data.records.map((record, index) => (
                  <tr key={`${record.type}-${record.payment_id || record.order_id}-${index}`} className="border-t border-brand-navy/10 align-top">
                    <td className="px-4 py-3">{record.yoco_payment_id || '—'}</td>
                    <td className="px-4 py-3">{record.order_id ? `#${record.order_id}` : '—'}</td>
                    <td className="px-4 py-3">{record.payment_amount == null ? '—' : money(record.payment_amount)}</td>
                    <td className="px-4 py-3">{record.order_amount == null ? '—' : money(record.order_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={record.mismatch ? 'badge-danger' : 'badge-success'}>{record.mismatch ? 'Review' : 'Matched'}</span>
                      {record.issues.length > 0 && <p className="mt-2 max-w-xs text-xs text-red-700">{record.issues.join(' · ')}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function OrdersPanel() {
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await adminRequest('/admin/orders')
      setOrders(data.orders || [])
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function advance(order, status) {
    try {
      await adminRequest(`/admin/orders/${order.order_id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: 'Updated from admin order dashboard' }),
      })
      setMessage(`Order #${order.order_id} moved to ${status}. Track that order on the customer tracking page.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Order dashboard</h2>
        <p className="mt-1 text-sm text-brand-navy/60">Converted quotes appear here immediately. Progress orders through valid fulfilment states and verify the same status on the customer tracking page.</p>
      </div>
      {error && <Notice type="error">{error}</Notice>}
      {message && <Notice type="success">{message}</Notice>}
      <div className="grid gap-3 md:grid-cols-2">
        {orders.map((order) => (
          <article key={order.order_id} className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-brand-navy/50">Order #{order.order_id}{order.quote_id ? ` · from quote #${order.quote_id}` : ''}</p>
                <p className="font-semibold">{order.status}</p>
                <p className="mt-1 text-sm text-brand-navy/60">{order.customer_name || 'Registered customer'} · {money(order.total_amount)}</p>
              </div>
              <a className="text-sm font-semibold text-brand-rust" href="#/track">Open tracker</a>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {(STATUS_TRANSITIONS[order.status] || []).map((status) => (
                <button key={status} className="btn-secondary" onClick={() => advance(order, status)}>Move to {status}</button>
              ))}
              {(STATUS_TRANSITIONS[order.status] || []).length === 0 && <span className="text-sm text-brand-navy/50">Final state reached.</span>}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default function AdminSprint3() {
  const [token, setTokenState] = useState(getAdminToken())
  const [admin, setAdmin] = useState(null)
  const [tab, setTab] = useState('quotes')
  const [error, setError] = useState('')

  async function enableDemoAdmin() {
    setError('')
    try {
      const data = await apiPost('/auth/dev-admin-token', {})
      setAdminToken(data.token)
      setTokenState(data.token)
      setAdmin(data.admin)
    } catch (err) {
      setError(err.message)
    }
  }

  function signOut() {
    setAdminToken('')
    setTokenState('')
    setAdmin(null)
  }

  if (!token) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-14">
        <p className="section-kicker">Sprint 3 admin</p>
        <h1 className="page-title">Admin workspace</h1>
        <p className="page-subtitle">The Sprint 3 APIs are protected by an admin JWT. For local development, the backend provides a development-only token endpoint that is disabled in production.</p>
        <div className="card mt-8">
          <h2 className="text-lg font-semibold">Local testing access</h2>
          <p className="mt-2 text-sm leading-6 text-brand-navy/65">Run the database migrations and seeders first, then click below. This uses the seeded Sprint 3 demo admin account.</p>
          {error && <div className="mt-4"><Notice type="error">{error}</Notice></div>}
          <button className="btn-primary mt-5" onClick={enableDemoAdmin}>Enable local admin access</button>
        </div>
      </section>
    )
  }

  const tabs = [
    ['quotes', 'Quotes'],
    ['orders', 'Orders'],
    ['inventory', 'Inventory'],
    ['payments', 'Payments'],
  ]

  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="section-kicker">Sprint 3 admin</p>
          <h1 className="page-title">Admin workspace</h1>
          <p className="page-subtitle">Quote processing, live order status updates, inventory correction and payment reconciliation.</p>
        </div>
        <div className="text-right">
          {admin && <p className="text-sm text-brand-navy/55">{admin.name}</p>}
          <button className="mt-1 text-sm font-semibold text-brand-rust" onClick={signOut}>Clear admin token</button>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap gap-2 border-b border-brand-navy/10 pb-3">
        {tabs.map(([key, label]) => (
          <button key={key} className={tab === key ? 'tab-active' : 'tab'} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      <div className="mt-7">
        {tab === 'quotes' && <QuotesPanel />}
        {tab === 'orders' && <OrdersPanel />}
        {tab === 'inventory' && <InventoryPanel />}
        {tab === 'payments' && <PaymentsPanel />}
      </div>
    </section>
  )
}
