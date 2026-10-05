// src/pages/AdminQuotes.jsx
// Sprint 3 — admin quote dashboard: newest first, price, send, convert
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle,
  DollarSign,
  FileText,
  Mail,
  MessageCircle,
  RefreshCw,
} from 'lucide-react'
import { api } from '../api/client'
import { buildQuoteMessage, toWhatsAppNumber } from '../lib/quoteLinks'
import AdminLayout, { Modal, Notice } from '../components/AdminLayout'

const STATUS_STYLES = {
  New: 'bg-yellow-100 text-yellow-800',
  Priced: 'bg-blue-100 text-blue-800',
  Sent: 'bg-purple-100 text-purple-800',
  Converted: 'bg-green-100 text-green-800',
}

const quoteItems = (quote) => quote.QuoteItems || []

const catalogueTotal = (quote) =>
  quoteItems(quote).reduce(
    (sum, item) => sum + Number(item.Product?.price || 0) * Number(item.quantity || 0),
    0
  )

export default function AdminQuotes() {
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [selected, setSelected] = useState(null)
  const [price, setPrice] = useState('')

  // State is only set inside promise callbacks so this is safe to call from an effect
  const fetchQuotes = () =>
    api
      .adminQuotes()
      .then((result) =>
        // API already sorts newest first; sort again defensively
        setQuotes(
          [...(result.quotes || [])].sort(
            (a, b) => new Date(b.created_at) - new Date(a.created_at)
          )
        )
      )
      .catch((err) =>
        setNotice({ type: 'error', text: err.message || 'Unable to load quote requests' })
      )
      .finally(() => setLoading(false))

  useEffect(() => {
    fetchQuotes()
  }, [])

  const loadQuotes = async () => {
    setLoading(true)
    await fetchQuotes()
  }

  const openPriceDialog = (quote) => {
    setSelected(quote)
    setPrice(quote.admin_price ? String(quote.admin_price) : catalogueTotal(quote).toFixed(2))
  }

  const savePrice = async () => {
    if (!price || Number(price) <= 0) {
      setNotice({ type: 'error', text: 'Please enter a valid quote price.' })
      return
    }
    try {
      await api.priceQuote(selected.quote_id, Number(price))
      setNotice({ type: 'success', text: `Price saved for quote #${selected.quote_id}.` })
      setSelected(null)
      await loadQuotes()
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to save quote price' })
    }
  }

  const markSent = async (quote) => {
    if (quote.status !== 'Priced') return
    try {
      await api.markQuoteSent(quote.quote_id)
      await loadQuotes()
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to mark quote as sent' })
    }
  }

  const sendEmail = async (quote) => {
    const email = quote.email || (String(quote.contact).includes('@') ? quote.contact : '')
    if (!email) {
      setNotice({ type: 'error', text: 'No customer email address is available for this quote.' })
      return
    }
    // Opens the admin's mail client with the quote pre-filled
    window.open(
      `mailto:${email}?subject=${encodeURIComponent(
        `KZN Fasteners Quote #${quote.quote_id}`
      )}&body=${encodeURIComponent(buildQuoteMessage(quote))}`,
      '_self'
    )
    await markSent(quote)
  }

  const sendWhatsApp = async (quote) => {
    const rawPhone = quote.phone || (!String(quote.contact).includes('@') ? quote.contact : '')
    const phone = toWhatsAppNumber(rawPhone)
    if (!phone) {
      setNotice({ type: 'error', text: 'No customer phone number is available for this quote.' })
      return
    }
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(buildQuoteMessage(quote))}`,
      '_blank',
      'noopener,noreferrer'
    )
    await markSent(quote)
  }

  const convertToOrder = async (quote) => {
    if (!window.confirm(`Convert quote #${quote.quote_id} to a live order?`)) return
    try {
      const result = await api.convertQuote(quote.quote_id)
      setNotice({
        type: 'success',
        text: `Quote #${quote.quote_id} converted to order ORD-${String(result.order.order_id).padStart(5, '0')}. It is now visible in Orders.`,
      })
      await loadQuotes()
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to convert quote' })
    }
  }

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-bold text-gray-900">Quote Requests</h1>
          <p className="text-sm text-gray-500">
            Review requests, assign pricing and convert accepted quotes into orders.
          </p>
        </div>
        <button
          type="button"
          onClick={loadQuotes}
          disabled={loading}
          className="flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {loading ? (
        <p className="text-sm text-gray-500">Loading quote requests...</p>
      ) : quotes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <FileText className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <p className="text-sm text-gray-500">No quote requests yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {quotes.map((quote) => (
            <article
              key={quote.quote_id}
              data-testid="quote-card"
              className="rounded-lg border border-gray-200 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Quote #{quote.quote_id}</h3>
                  <p className="mt-1 text-xs text-gray-500">
                    {new Date(quote.created_at).toLocaleString()} · via {quote.submission_channel || 'Website'}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[quote.status] || 'bg-gray-100 text-gray-700'}`}>
                  {quote.status}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 px-6 py-4 sm:grid-cols-3">
                <div>
                  <p className="mb-1 text-xs font-medium text-gray-500">Customer</p>
                  <p className="text-sm font-medium text-gray-900">{quote.name}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium text-gray-500">Email</p>
                  <p className="break-all text-sm text-gray-900">{quote.email || '—'}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium text-gray-500">Phone</p>
                  <p className="text-sm text-gray-900">{quote.phone || quote.contact || '—'}</p>
                </div>
              </div>

              {quote.message && (
                <div className="px-6 pb-4">
                  <p className="mb-1 text-xs font-medium text-gray-500">Message</p>
                  <p className="rounded bg-gray-50 p-3 text-sm text-gray-700">{quote.message}</p>
                </div>
              )}

              <div className="border-t border-gray-100 px-6 py-4">
                <p className="mb-3 text-xs font-medium text-gray-500">Items ({quoteItems(quote).length})</p>
                <div className="space-y-2">
                  {quoteItems(quote).map((item) => (
                    <div key={item.quote_item_id} className="flex items-center gap-3 text-sm">
                      <span className="flex-1 text-gray-900">
                        {item.Product?.name || `Product ${item.product_id}`}
                        {item.color_name && <span className="ml-1 font-medium text-red-700">({item.color_name})</span>}
                      </span>
                      <span className="text-xs text-gray-500">Qty: {item.quantity}</span>
                      <span className="w-24 text-right text-gray-700">
                        R{(Number(item.Product?.price || 0) * Number(item.quantity)).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                {quote.admin_price && (
                  <div className="mt-4 rounded-md bg-red-50 p-3">
                    <p className="text-xs text-gray-500">Quoted Price</p>
                    <p className="text-xl font-bold text-red-600">R{Number(quote.admin_price).toFixed(2)}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4">
                {quote.status !== 'Converted' && (
                  <button type="button" onClick={() => openPriceDialog(quote)} className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">
                    <DollarSign className="h-4 w-4" />
                    {quote.admin_price ? 'Update Price' : 'Set Quote Price'}
                  </button>
                )}
                {quote.admin_price && quote.status !== 'Converted' && (
                  <>
                    <button type="button" onClick={() => sendEmail(quote)} className="flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                      <Mail className="h-4 w-4" /> Email
                    </button>
                    <button type="button" onClick={() => sendWhatsApp(quote)} className="flex items-center gap-1.5 rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700">
                      <MessageCircle className="h-4 w-4" /> WhatsApp
                    </button>
                    <button type="button" onClick={() => convertToOrder(quote)} className="flex items-center gap-1.5 rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800">
                      <CheckCircle className="h-4 w-4" /> Convert to Order
                    </button>
                  </>
                )}
                {quote.status === 'Converted' && quote.converted_order_id && (
                  <Link to="/admin/orders" className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    Order ORD-{String(quote.converted_order_id).padStart(5, '0')}
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <Modal title={`Set Quote Price - #${selected.quote_id}`} onClose={() => setSelected(null)}>
          <div className="mb-4 space-y-2 rounded bg-gray-50 p-4">
            {quoteItems(selected).map((item) => (
              <div key={item.quote_item_id} className="flex justify-between text-sm">
                <span>{item.Product?.name || 'Product'}{item.color_name ? ` (${item.color_name})` : ''} x{item.quantity}</span>
                <span>R{(Number(item.Product?.price || 0) * Number(item.quantity)).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <label htmlFor="quotePrice" className="mb-1.5 block text-sm font-medium text-gray-700">
            Quote Price (R)
          </label>
          <input
            id="quotePrice"
            type="number"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
          />
          <p className="mt-1 text-xs text-gray-500">Adjust for bulk pricing or special requirements.</p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={savePrice} className="flex-1 rounded-md bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">
              Save Price
            </button>
            <button type="button" onClick={() => setSelected(null)} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </AdminLayout>
  )
}
