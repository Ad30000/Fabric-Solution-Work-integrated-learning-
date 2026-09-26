import { useEffect, useState } from 'react'
import { apiGet } from '../api/client'
import Notice from '../components/Notice'

export default function Catalogue() {
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiGet('/products')
      .then((data) => setProducts(data.products || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function requestQuote(productId) {
    sessionStorage.setItem(
      'kzn_quote_items',
      JSON.stringify([{ product_id: productId, quantity: 1 }]),
    )
    window.location.hash = '#/quote'
  }

  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <p className="section-kicker">Storefront dependency</p>
        <h1 className="page-title">Product catalogue</h1>
        <p className="page-subtitle">
          This lightweight catalogue is included so Sprint 3 quote selection and inventory changes can be tested end-to-end.
        </p>
      </div>

      {error && <Notice type="error">{error}</Notice>}
      {loading ? (
        <p className="text-brand-navy/60">Loading products…</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const inStock = Number(product.stock_quantity) > 0
            return (
              <article key={product.product_id} className="card flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-rust">
                      {product.Category?.name || 'Product'}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">{product.name}</h2>
                  </div>
                  <span className={inStock ? 'badge-success' : 'badge-danger'}>
                    {inStock ? `${product.stock_quantity} in stock` : 'Out of stock'}
                  </span>
                </div>
                <p className="mt-3 flex-1 text-sm leading-6 text-brand-navy/65">
                  {product.description || 'No description available.'}
                </p>
                <div className="mt-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-brand-navy/55">Catalogue price</p>
                    <p className="text-2xl font-bold">R {Number(product.price).toFixed(2)}</p>
                  </div>
                  <button className="btn-primary" onClick={() => requestQuote(product.product_id)}>
                    Request quote
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
