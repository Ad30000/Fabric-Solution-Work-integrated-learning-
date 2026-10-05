// src/pages/OrderTracking.jsx
// Sprint 3 — customer order tracking timeline
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle, Clock, Home, Package, Search, Truck } from 'lucide-react'
import { api } from '../api/client'
import { WHATSAPP_NUMBER } from '../lib/quoteLinks'
import usePageTitle from '../lib/usePageTitle'

const TRACKING_STEPS = [
  { label: 'Pending', icon: Clock, color: 'bg-yellow-500' },
  { label: 'Paid', icon: CheckCircle, color: 'bg-green-500' },
  { label: 'Shipped', icon: Package, color: 'bg-blue-500' },
  { label: 'Out for Delivery / Ready', icon: Truck, color: 'bg-purple-500' },
  { label: 'Delivered / Collected', icon: Home, color: 'bg-green-600' },
]

const formatOrderNumber = (id) => `ORD-${String(id).padStart(5, '0')}`

export default function OrderTracking() {
  usePageTitle('Track Your Order')
  const [searchParams] = useSearchParams()

  // ?order=12 (from the order confirmation page) pre-fills the order number,
  // but nothing is shown until the customer also enters their email
  const [form, setForm] = useState({
    order: searchParams.get('order') || '',
    email: '',
  })
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const orderNumber = form.order.trim()
    const email = form.email.trim()
    if (!orderNumber || !email) {
      setError('Please enter your order number and the email address used for the order.')
      return
    }

    setLoading(true)
    setError('')
    try {
      setOrder(await api.trackOrder(orderNumber, email))
    } catch (err) {
      setOrder(null)
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const stage = Number(order?.current_stage || 0)
  const isPaid = stage >= 1

  const inputClass =
    'w-full rounded-md border border-transparent bg-gray-100 px-4 py-3 text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500'

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 text-4xl font-bold text-gray-900">Track Your Order</h1>

      <form onSubmit={handleSubmit} noValidate className="mb-8 rounded-lg border border-gray-200 bg-white p-6">
        <p className="mb-5 text-sm text-gray-600">
          Enter your order number and the email address you used at checkout
          (or on your quote). We ask for both to keep your details private.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="orderId" className="mb-1.5 block text-sm font-medium text-gray-700">
              Order Number
            </label>
            <input
              id="orderId"
              name="order"
              value={form.order}
              onChange={handleChange}
              placeholder="e.g. ORD-00012 or 12"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="orderEmail" className="mb-1.5 block text-sm font-medium text-gray-700">
              Email Address
            </label>
            <input
              id="orderEmail"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputClass}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-60 sm:w-auto"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div role="alert" className="mb-8 rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
          {error}
        </div>
      )}

      {order && (
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Order {order.order_number || formatOrderNumber(order.order_id)}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Placed on {new Date(order.created_at).toLocaleDateString()}
                </p>
              </div>
              <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">
                {order.status}
              </span>
            </div>

            <h3 className="mb-5 text-lg font-semibold text-gray-900">Order Status</h3>
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-5">
              {TRACKING_STEPS.map((step, index) => {
                const Icon = step.icon
                const complete = index <= stage
                const active = index === stage
                return (
                  <li
                    key={step.label}
                    data-testid={`tracking-step-${index}`}
                    aria-current={active ? 'step' : undefined}
                    className="flex items-center gap-3 sm:flex-col sm:text-center"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                        complete ? step.color : 'bg-gray-200'
                      } ${active ? 'ring-4 ring-red-100' : ''}`}
                    >
                      <Icon className={`h-5 w-5 ${complete ? 'text-white' : 'text-gray-400'}`} />
                    </div>
                    <div>
                      <p className={`text-xs sm:mt-2 ${complete ? 'font-medium text-gray-900' : 'text-gray-400'}`}>
                        {step.label}
                      </p>
                      {active && <p className="mt-1 text-[11px] font-semibold text-red-600">Current stage</p>}
                    </div>
                  </li>
                )
              })}
            </ol>

            {order.history?.length > 0 && (
              <div className="mt-8 border-t border-gray-100 pt-6">
                <h3 className="mb-3 text-lg font-semibold text-gray-900">Status History</h3>
                <ul className="space-y-3">
                  {order.history.map((entry) => (
                    <li
                      key={entry.history_id || `${entry.status}-${entry.changed_at}`}
                      className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3 text-sm last:border-0"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{entry.status}</p>
                        {entry.note && <p className="text-gray-500">{entry.note}</p>}
                      </div>
                      <p className="whitespace-nowrap text-gray-500">
                        {new Date(entry.changed_at).toLocaleString()}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 grid gap-4 border-t border-gray-100 pt-6 text-sm md:grid-cols-2">
              <div>
                <p className="text-gray-500">Name</p>
                <p className="text-gray-900">{order.customer_name || 'Customer'}</p>
              </div>
              <div>
                <p className="text-gray-500">Payment Status</p>
                <p className="text-gray-900">{isPaid ? 'Paid' : 'Pending Payment'}</p>
              </div>
              {order.delivery_address && (
                <div className="md:col-span-2">
                  <p className="text-gray-500">Delivery Address</p>
                  <p className="text-gray-900">{order.delivery_address}</p>
                </div>
              )}
            </div>

            {order.items?.length > 0 && (
              <div className="mt-8 border-t border-gray-100 pt-6">
                <h3 className="mb-3 text-lg font-semibold text-gray-900">Order Items</h3>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.item_id} className="flex items-center gap-4 border-b border-gray-100 pb-3 last:border-0">
                      {item.product?.image_url ? (
                        <img src={item.product.image_url} alt={item.product.name} className="h-14 w-14 rounded-md object-cover" />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-md bg-gray-100">
                          <Package className="h-5 w-5 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{item.product?.name || 'Product'}</p>
                        {item.color_name && <p className="text-xs text-gray-700">Colour: {item.color_name}</p>}
                        <p className="text-xs text-gray-500">Quantity: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-gray-900">
                        R{(Number(item.unit_price) * Number(item.quantity)).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-between border-t border-gray-200 pt-4 text-lg font-bold">
                  <span>Total</span>
                  <span className="text-red-600">R{Number(order.total_amount).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/products" className="flex-1 rounded-md border border-gray-300 py-3 text-center font-semibold text-gray-700 hover:bg-gray-50">
              Continue Shopping
            </Link>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                `Hello, I need help with order ${order.order_number || formatOrderNumber(order.order_id)}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 rounded-md bg-green-600 py-3 text-center font-semibold text-white hover:bg-green-700"
            >
              Contact Support
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

// References (Sprint 4 updates)
//
// Title: useSearchParams | React Router
// Author: React Router (Remix)
// Date: (N/A)
// Version: react-router-dom 7.18.4
// Availability: https://reactrouter.com/api/hooks/useSearchParams
//
// Title: useState – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useState
//
// Title: Authentication - OWASP Cheat Sheet Series
// Author: OWASP Foundation
// Date: (N/A)
// Version: (N/A)
// Availability: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
