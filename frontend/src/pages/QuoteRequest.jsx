import { useEffect, useMemo, useState } from 'react'
import { apiGet, apiPost } from '../api/client'
import Notice from '../components/Notice'
import { whatsappUrl } from '../utils/whatsapp'

const BUSINESS_WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER || '27820000000'

function loadSavedSelection() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('kzn_quote_items') || '[]')
    return Object.fromEntries(saved.map((item) => [String(item.product_id), item.quantity || 1]))
  } catch {
    return {}
  }
}

export default function QuoteRequest() {
  const [products, setProducts] = useState([])
  const [selection, setSelection] = useState(loadSavedSelection)
  const [form, setForm] = useState({ name: '', contact: '', message: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    apiGet('/products')
      .then((data) => setProducts(data.products || []))
      .catch((err) => setError(err.message))
  }, [])

  const selectedItems = useMemo(
    () =>
      Object.entries(selection)
        .filter(([, quantity]) => Number(quantity) > 0)
        .map(([product_id, quantity]) => ({
          product_id: Number(product_id),
          quantity: Number(quantity),
        })),
    [selection],
  )

  function toggleProduct(productId) {
    const key = String(productId)
    setSelection((current) => {
      const next = { ...current }
      if (next[key]) delete next[key]
      else next[key] = 1
      return next
    })
  }

  function setQuantity(productId, value) {
    const quantity = Math.max(1, Number.parseInt(value || '1', 10))
    setSelection((current) => ({ ...current, [String(productId)]: quantity }))
  }

  function payload(channel) {
    return {
      ...form,
      submission_channel: channel,
      items: selectedItems,
    }
  }

  async function submit(channel) {
    setError('')
    setSuccess('')
    if (selectedItems.length === 0) {
      setError('Select at least one product before sending the quote request.')
      return
    }

    const popup = channel === 'WhatsApp' ? window.open('', '_blank') : null
    setBusy(true)
    try {
      const data = await apiPost('/quotes', payload(channel))
      const quote = data.quote
      sessionStorage.removeItem('kzn_quote_items')

      if (channel === 'WhatsApp') {
        const lines = quote.QuoteItems.map(
          (item) => `• ${item.Product?.name || `Product ${item.product_id}`} × ${item.quantity}`,
        )
        const text = [
          `KZN Fasteners & Fabrics quote request #${quote.quote_id}`,
          `Name: ${quote.name}`,
          `Contact: ${quote.contact}`,
          '',
          'Products:',
          ...lines,
          quote.message ? `\nMessage: ${quote.message}` : '',
        ]
          .filter(Boolean)
          .join('\n')
        const url = whatsappUrl(BUSINESS_WHATSAPP, text)
        if (popup) popup.location.href = url
        else window.location.href = url
        setSuccess(`Quote #${quote.quote_id} was logged before WhatsApp opened.`)
      } else {
        setSuccess(`Quote #${quote.quote_id} was submitted and is now visible in the admin quote dashboard.`)
      }
    } catch (err) {
      if (popup) popup.close()
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-5 py-10">
      <p className="section-kicker">Sprint 3</p>
      <h1 className="page-title">Request a quote</h1>
      <p className="page-subtitle">
        Select one or more products, enter your contact details, then submit on the website or send the same request through WhatsApp.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card">
          <h2 className="text-lg font-semibold">1. Select products</h2>
          <div className="mt-4 space-y-3">
            {products.map((product) => {
              const selected = Boolean(selection[String(product.product_id)])
              return (
                <div key={product.product_id} className="rounded-xl border border-brand-navy/10 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleProduct(product.product_id)}
                        className="h-4 w-4"
                      />
                      <span>
                        <span className="block font-semibold">{product.name}</span>
                        <span className="text-sm text-brand-navy/55">R {Number(product.price).toFixed(2)}</span>
                      </span>
                    </label>
                    {selected && (
                      <label className="flex items-center gap-2 text-sm">
                        Qty
                        <input
                          className="field w-20"
                          type="number"
                          min="1"
                          value={selection[String(product.product_id)]}
                          onChange={(event) => setQuantity(product.product_id, event.target.value)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold">2. Your details</h2>
          <div className="mt-4 space-y-4">
            <label className="field-label">
              Name
              <input
                className="field"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                maxLength="100"
                required
              />
            </label>
            <label className="field-label">
              Phone or email
              <input
                className="field"
                value={form.contact}
                onChange={(event) => setForm({ ...form, contact: event.target.value })}
                maxLength="150"
                required
              />
            </label>
            <label className="field-label">
              Optional message
              <textarea
                className="field min-h-28"
                value={form.message}
                onChange={(event) => setForm({ ...form, message: event.target.value })}
                maxLength="2000"
              />
            </label>
          </div>

          <div className="mt-5 space-y-3">
            {error && <Notice type="error">{error}</Notice>}
            {success && <Notice type="success">{success}</Notice>}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button disabled={busy} className="btn-secondary" onClick={() => submit('Website')}>
              {busy ? 'Sending…' : 'Submit quote'}
            </button>
            <button disabled={busy} className="btn-primary" onClick={() => submit('WhatsApp')}>
              Send via WhatsApp
            </button>
          </div>
          <p className="mt-3 text-xs leading-5 text-brand-navy/50">
            Local demo WhatsApp number: {BUSINESS_WHATSAPP}. Set VITE_WHATSAPP_NUMBER in frontend/.env to use the business number.
          </p>
        </div>
      </div>
    </section>
  )
}
