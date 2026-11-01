// src/pages/QuoteRequest.jsx
// Sprint 3 — quote request form (website submission or WhatsApp deep link)
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MessageSquare, Send } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { api } from '../api/client'
import { buildWhatsAppQuoteLink } from '../lib/quoteLinks'
import ConsentCheckbox from '../components/ConsentCheckbox'
import { trackEvent } from '../lib/analytics'
import usePageTitle from '../lib/usePageTitle'
import { cartKey } from '../lib/cart'
import ColourDot from '../components/ColourDot'

export default function QuoteRequest() {
  usePageTitle('Request a Quote')
  const { cartItems, clearCart } = useCart()
  const navigate = useNavigate()
  const location = useLocation()

  // "Request a Quote" on a product page passes that product + quantity in
  // router state; otherwise the quote is for everything in the cart.
  const fromProduct = Array.isArray(location.state?.items)
    ? location.state.items
    : null
  const items = useMemo(
    () =>
      (fromProduct || cartItems).map((item) => ({
        product_id: Number(item.product_id),
        variant_id: item.variant_id || null,
        color_name: item.color_name || null,
        color_hex: item.color_hex || null,
        name: item.name,
        image_url: item.image_url || item.image || null,
        quantity: Number(item.quantity) || 1,
      })),
    [fromProduct, cartItems]
  )

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [consent, setConsent] = useState(false)

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const validate = (requireEmail) => {
    if (!form.name.trim() || !form.phone.trim() || (requireEmail && !form.email.trim())) {
      setError(
        requireEmail
          ? 'Please fill in all required fields.'
          : 'Please enter your name and phone number.'
      )
      return false
    }
    if (items.length === 0) {
      setError('Please add at least one product to your quote.')
      return false
    }
    if (!consent) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.')
      return false
    }
    setError('')
    return true
  }

  const payload = (channel) => ({
    name: form.name.trim(),
    contact: form.phone.trim() || form.email.trim(),
    email: form.email.trim() || null,
    phone: form.phone.trim() || null,
    message: form.message.trim(),
    submission_channel: channel,
    popia_consent: consent, // POPIA: recorded with the quote on the server
    items: items.map(({ product_id, variant_id, quantity }) => ({
      product_id,
      quantity,
      ...(variant_id ? { variant_id } : {}), // chosen colour, if any
    })),
  })

  const finish = () => {
    // Only empty the cart if the quote was built from it
    if (!fromProduct) clearCart()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate(true)) return

    setSubmitting(true)
    try {
      const result = await api.createQuote(payload('Website'))
      trackEvent('generate_lead', { method: 'website_quote' })
      finish()
      navigate(`/quote/success?quoteId=${result.quote.quote_id}`)
    } catch (err) {
      setError(err.message || 'Could not submit your quote request.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleWhatsApp = async () => {
    if (!validate(false)) return

    // Open the tab synchronously so mobile browsers don't block the popup,
    // then point it at the pre-filled message once the quote is logged.
    const popup = window.open('', '_blank')
    setSubmitting(true)
    let quoteId = null
    try {
      const result = await api.createQuote(payload('WhatsApp'))
      trackEvent('generate_lead', { method: 'whatsapp_quote' })
      quoteId = result.quote.quote_id
    } catch (err) {
      // Still let the customer reach us on WhatsApp even if logging failed
      console.error('Quote logging failed', err)
    }

    const link = buildWhatsAppQuoteLink({ form, items, quoteId })
    if (popup) {
      popup.opener = null
      popup.location.href = link
    } else {
      window.location.href = link
    }
    finish()
    setSubmitting(false)
  }

  const inputClass =
    'w-full rounded-md border border-transparent bg-gray-100 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500'

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 text-4xl font-bold text-gray-900">Request a Quote</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-2" noValidate>
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-6 text-lg font-semibold text-gray-900">Your Information</h2>

            <div className="space-y-5">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input id="name" name="name" value={form.name} onChange={handleChange} placeholder="John Doe" className={inputClass} />
              </div>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email Address <span className="text-red-500">*</span>
                  <span className="ml-1 text-xs font-normal text-gray-400">(optional for WhatsApp)</span>
                </label>
                <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="john@example.com" className={inputClass} />
              </div>
              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+27 72 000 0000" className={inputClass} />
              </div>
              <div>
                <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Additional Message (Optional)
                </label>
                <textarea id="message" name="message" rows={4} value={form.message} onChange={handleChange} placeholder="Any special requirements or questions..." className={`${inputClass} resize-none`} />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <ConsentCheckbox id="quote-consent" checked={consent} onChange={setConsent} />
          </div>

          {error && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
            <p className="text-sm text-gray-600">
              Submit your quote request and we&apos;ll get back to you with pricing within 24 hours.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-gray-900 py-3 font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
            >
              <MessageSquare className="h-5 w-5" />
              {submitting ? 'Submitting...' : 'Submit Quote Request'}
            </button>

            <div className="flex items-center gap-3 text-xs uppercase text-gray-400">
              <span className="h-px flex-1 bg-gray-200" /> Or <span className="h-px flex-1 bg-gray-200" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleWhatsApp}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-green-600 py-3 font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
            >
              <Send className="h-5 w-5" />
              Send via WhatsApp
            </button>
          </div>
        </form>

        <div className="lg:col-span-1">
          <div className="sticky top-6 rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-5 text-lg font-semibold text-gray-900">Items for Quote</h2>
            {items.length === 0 ? (
              <div className="py-8 text-center">
                <p className="mb-4 text-gray-500">No items selected</p>
                <Link to="/products" className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Browse Products
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={cartKey(item)} className="flex items-center gap-3 border-b border-gray-100 pb-3 last:border-0">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="h-14 w-14 shrink-0 rounded-md bg-gray-100 object-cover" />
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-md bg-gray-100" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{item.name}</p>
                      {item.color_name && (
                        <p className="flex items-center gap-1.5 text-xs text-gray-700">
                          <ColourDot hex={item.color_hex} size="h-3 w-3" />
                          Colour: {item.color_name}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">Quantity: {item.quantity}</p>
                    </div>
                  </div>
                ))}
                <p className="pt-2 text-sm text-gray-600">
                  Total items: {items.reduce((sum, item) => sum + item.quantity, 0)}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// References (Sprint 4 updates)
//
// Title: Recommended events
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4
// Availability: https://developers.google.com/analytics/devguides/collection/ga4/reference/events
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
