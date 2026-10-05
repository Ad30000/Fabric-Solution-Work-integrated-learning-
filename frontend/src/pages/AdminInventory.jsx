// src/pages/AdminInventory.jsx
// Sprint 3 — view stock levels, flag zero-stock items, audited manual adjustments
import { useEffect, useState } from 'react'
import { AlertTriangle, History, Package, RefreshCw } from 'lucide-react'
import { api } from '../api/client'
import AdminLayout, { Modal, Notice } from '../components/AdminLayout'
import ColourDot from '../components/ColourDot'

function StockBadge({ quantity }) {
  if (quantity === 0) {
    return (
      <span className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-medium text-white">
        <AlertTriangle className="h-3 w-3" /> Out of Stock
      </span>
    )
  }
  if (quantity < 10) {
    return <span className="shrink-0 whitespace-nowrap rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-800">Low Stock</span>
  }
  return <span className="shrink-0 whitespace-nowrap rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">In Stock</span>
}

export default function AdminInventory() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)

  const [selected, setSelected] = useState(null)
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const [auditProduct, setAuditProduct] = useState(null)
  const [audit, setAudit] = useState([])

  // State is only set inside promise callbacks so this is safe to call from an effect
  const fetchInventory = () =>
    api
      .inventory()
      .then((result) => setProducts(result.products || []))
      .catch((err) =>
        setNotice({ type: 'error', text: err.message || 'Unable to load inventory' })
      )
      .finally(() => setLoading(false))

  useEffect(() => {
    fetchInventory()
  }, [])

  const loadInventory = async () => {
    setLoading(true)
    await fetchInventory()
  }

  // For products with colours, `colour` says which colour's stock to change
  const openAdjust = (product, colour = null) => {
    setSelected({ ...product, colour })
    setQuantity(String(colour ? colour.stock_quantity : product.stock_quantity))
    setReason('')
  }
  const selectedLabel = selected
    ? `${selected.name}${selected.colour ? ` (${selected.colour.color_name})` : ''}`
    : ''

  const saveAdjustment = async () => {
    const next = Number(quantity)
    if (quantity === '' || !Number.isInteger(next) || next < 0) {
      setNotice({ type: 'error', text: 'Stock quantity must be a whole number of 0 or more.' })
      return
    }
    if (reason.trim().length < 3) {
      setNotice({ type: 'error', text: 'Please enter a reason for the stock adjustment.' })
      return
    }
    setSaving(true)
    try {
      if (selected.colour) {
        await api.adjustInventory(selected.product_id, next, reason.trim(), selected.colour.variant_id)
      } else {
        await api.adjustInventory(selected.product_id, next, reason.trim())
      }
      setNotice({ type: 'success', text: `Stock for "${selectedLabel}" updated to ${next}. Audit entry recorded.` })
      setSelected(null)
      // The storefront reads stock straight from the API, so it updates immediately
      await loadInventory()
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to update stock' })
    } finally {
      setSaving(false)
    }
  }

  const showAudit = async (product) => {
    setAuditProduct(product)
    setAudit([])
    try {
      const result = await api.inventoryAudit(product.product_id)
      setAudit(result.adjustments || [])
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to load inventory history' })
    }
  }

  const zeroCount = products.filter((p) => Number(p.stock_quantity) === 0).length

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-sm text-gray-500">View stock levels and record manual stock corrections.</p>
        </div>
        <button
          type="button"
          onClick={loadInventory}
          disabled={loading}
          className="flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {!loading && zeroCount > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4" />
          {zeroCount} {zeroCount === 1 ? 'product is' : 'products are'} out of stock
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading inventory...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const stock = Number(product.stock_quantity)
            return (
              <article
                key={product.product_id}
                data-testid={`inventory-card-${product.product_id}`}
                className={`rounded-lg border bg-white p-5 shadow-sm ${stock === 0 ? 'border-red-300' : 'border-gray-200'}`}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs uppercase text-gray-500">{product.Category?.name || 'Product'}</p>
                    <h3 className="mt-1 truncate text-base font-semibold text-gray-900">{product.name}</h3>
                  </div>
                  <StockBadge quantity={stock} />
                </div>
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100">
                    <Package className="h-6 w-6 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{product.variants?.length > 0 ? 'Total stock (all colours)' : 'Current stock'}</p>
                    <p className="text-3xl font-bold text-gray-900" data-testid={`stock-${product.product_id}`}>
                      {stock}
                    </p>
                  </div>
                </div>
                {product.variants?.length > 0 && (
                  <ul className="mb-4 divide-y divide-gray-100 rounded-md border border-gray-200" aria-label={`Colours of ${product.name}`}>
                    {product.variants.map((colour) => {
                      const colourStock = Number(colour.stock_quantity)
                      return (
                        <li key={colour.variant_id} className="flex items-center gap-2 px-3 py-2 text-sm">
                          <ColourDot hex={colour.color_hex} />
                          <span className="min-w-0 flex-1 truncate text-gray-800">{colour.color_name}</span>
                          <span className={`font-semibold ${colourStock === 0 ? 'text-red-600' : colourStock < 10 ? 'text-orange-600' : 'text-gray-900'}`}>
                            {colourStock}
                          </span>
                          <button
                            type="button"
                            onClick={() => openAdjust(product, colour)}
                            aria-label={`Adjust stock for ${product.name} (${colour.color_name})`}
                            className="rounded border border-gray-300 px-2 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            Adjust
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <div className="flex gap-2">
                  {product.variants?.length > 0 ? (
                    <p className="flex-1 self-center text-xs text-gray-500">Stock is kept per colour - use Adjust next to a colour.</p>
                  ) : (
                    <button type="button" onClick={() => openAdjust(product)} className="flex-1 rounded-md bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700">
                      Adjust Stock
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => showAudit(product)}
                    title="View audit history"
                    aria-label={`View audit history for ${product.name}`}
                    className="rounded-md border border-gray-300 px-3 text-gray-700 hover:bg-gray-50"
                  >
                    <History className="h-4 w-4" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {selected && (
        <Modal title={`Adjust Stock - ${selectedLabel}`} onClose={() => setSelected(null)}>
          <div className="space-y-4">
            <div>
              <label htmlFor="stockQuantity" className="mb-1.5 block text-sm font-medium text-gray-700">
                New Stock Quantity
              </label>
              <input
                id="stockQuantity"
                type="number"
                min="0"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </div>
            <div>
              <label htmlFor="reason" className="mb-1.5 block text-sm font-medium text-gray-700">
                Reason for Adjustment
              </label>
              <input
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. New shipment received"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={saving} onClick={saveAdjustment} className="flex-1 rounded-md bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Adjustment'}
              </button>
              <button type="button" onClick={() => setSelected(null)} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {auditProduct && (
        <Modal title={`Inventory Audit - ${auditProduct.name}`} onClose={() => setAuditProduct(null)} wide>
          {audit.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No manual adjustments recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {audit.map((entry) => {
                const change = Number(entry.change_amount)
                return (
                  <li key={entry.adjustment_id} className="flex justify-between gap-4 rounded-lg border border-gray-200 p-4">
                    <div>
                      <p className="font-medium text-gray-900">
                        {entry.old_quantity} → {entry.new_quantity}{' '}
                        <span className={change >= 0 ? 'text-green-600' : 'text-red-600'}>
                          ({change >= 0 ? '+' : ''}{change})
                        </span>
                      </p>
                      <p className="text-sm text-gray-600">{entry.reason}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Admin: {entry.Admin?.name || `#${entry.admin_id}`}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-xs text-gray-500">
                      {new Date(entry.created_at).toLocaleString()}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}

// References (Sprint 4 updates)
//
// Title: useState – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useState
