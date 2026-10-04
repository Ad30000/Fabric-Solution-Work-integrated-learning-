import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle,
  Package,
  ShoppingCart,
} from 'lucide-react'
import { getProduct, getProducts } from '../api/products'
import SlowLoadingNotice from '../components/SlowLoadingNotice'
import usePageTitle from '../lib/usePageTitle'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [relatedProducts, setRelatedProducts] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)
  usePageTitle(product?.name || (loading ? 'Loading product' : 'Product'))

  useEffect(() => {
  async function loadProduct() {
    try {
      setLoading(true)
      setError('')

      const [productData, productsData] = await Promise.all([
        getProduct(id),
        getProducts(),
      ])

      setProduct(productData)

      const related = Array.isArray(productsData)
        ? productsData
            .filter(
              (item) =>
                Number(item.product_id) !==
                  Number(productData.product_id) &&
                Number(item.category_id) ===
                  Number(productData.category_id)
            )
            .slice(0, 4)
        : []

      setRelatedProducts(related)
    } catch (err) {
      setError(err.message || 'Unable to load product.')
    } finally {
      setLoading(false)
    }
  }

  loadProduct()
}, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-12">
        <div className="mx-auto max-w-7xl">
          <SlowLoadingNotice />
          <div className="h-6 w-20 animate-pulse rounded bg-gray-200" />

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div className="aspect-[4/3] animate-pulse rounded-lg bg-gray-200" />

            <div className="space-y-5">
              <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
              <div className="h-10 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="h-10 w-32 animate-pulse rounded bg-gray-200" />
              <div className="h-28 animate-pulse rounded-lg bg-gray-200" />
              <div className="h-24 animate-pulse rounded-lg bg-gray-200" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="rounded-lg border bg-white p-8 text-center shadow-sm">
          <h2 className="text-2xl font-semibold text-gray-900">
            Product not found
          </h2>

          <p className="mt-2 text-gray-500">
            {error || 'The requested product could not be found.'}
          </p>

          <Link
            to="/products"
            className="mt-6 inline-flex rounded-md bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700"
          >
            Back to Products
          </Link>
        </div>
      </div>
    )
  }

  const inStock = Number(product.stock_quantity) > 0

  const displayPrice =
    product.on_sale && product.sale_price
      ? Number(product.sale_price)
      : Number(product.price)

  const category = product.Category?.name || product.material_type || 'Product'

  function handleQuantityChange(value) {
    const nextQuantity = Number(value)

    if (!Number.isFinite(nextQuantity)) {
      setQuantity(1)
      return
    }

    setQuantity(
      Math.max(
        1,
        Math.min(Number(product.stock_quantity), nextQuantity)
      )
    )
  }

  function handleAddToCart() {
    if (!inStock) {
      return
    }
    
     //MDN,(N/A)
    const existingCart = JSON.parse(
      localStorage.getItem('kzn_cart') || '[]'
    )

    const existingItem = existingCart.find(
      (item) => item.product_id === product.product_id
    )

    let updatedCart

    if (existingItem) {
      updatedCart = existingCart.map((item) =>
        item.product_id === product.product_id
          ? {
              ...item,
              quantity: Math.min(
                item.quantity + quantity,
                Number(product.stock_quantity)
              ),
            }
          : item
      )
    } else {
      updatedCart = [
        ...existingCart,
        {
          ...product,
          quantity,
        },
      ]
    }

    localStorage.setItem(
      'kzn_cart',
      JSON.stringify(updatedCart)
    )

    window.dispatchEvent(new Event('cartUpdated'))

    setAdded(true)

    window.setTimeout(() => {
      setAdded(false)
    }, 1500)
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-7xl">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-8 inline-flex items-center text-sm font-medium text-gray-700 transition hover:text-red-600"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </button>

        <div className="grid gap-10 md:grid-cols-2">
          {/* Product image */}
          <div className="relative">
            <div className="overflow-hidden rounded-lg bg-gray-100">
              <img
                src={
                  product.image_url ||
                  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="600"%3E%3Crect width="800" height="600" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" font-family="sans-serif" font-size="24" fill="%239ca3af" text-anchor="middle"%3ENo Image%3C/text%3E%3C/svg%3E'
                }
                alt={product.name}
                decoding="async"
                className="aspect-[4/3] h-full w-full object-cover"
              />
            </div>

            {product.on_sale && (
              <span className="absolute left-4 top-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white">
                SALE
              </span>
            )}
          </div>

          {/* Product information */}
          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-500">
              {category}
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              {product.name}
            </h1>

            {/* Price */}
            <div className="mt-5">
              {product.on_sale && product.sale_price ? (
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-4xl font-bold text-red-600">
                    R{displayPrice.toFixed(2)}
                  </span>

                  <span className="text-xl text-gray-400 line-through">
                    R{Number(product.price).toFixed(2)}
                  </span>

                  <span className="text-sm font-medium text-green-600">
                    {Math.round(
                      (1 -
                        Number(product.sale_price) /
                          Number(product.price)) *
                        100
                    )}
                    % off
                  </span>
                </div>
              ) : (
                <span className="text-4xl font-bold text-red-600">
                  R{displayPrice.toFixed(2)}
                </span>
              )}
            </div>

            {/* Stock */}
            <div className="mt-7 rounded-lg border bg-white p-5">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-gray-600" />

                <span className="text-lg font-medium">
                  Stock Availability
                </span>
              </div>

              {inStock ? (
                <div className="mt-3 flex items-center gap-2 text-green-600">
                  <CheckCircle className="h-5 w-5" />

                  <span>
                    {product.stock_quantity} units available
                  </span>
                </div>
              ) : (
                <p className="mt-3 font-medium text-red-600">
                  Out of Stock
                </p>
              )}
            </div>

            {/* Description */}
            <div className="mt-7">
              <h2 className="text-xl font-semibold">
                Description
              </h2>

              <p className="mt-2 leading-7 text-gray-600">
                {product.description ||
                  'Quality upholstery supply.'}
              </p>
            </div>

            {/* Quantity */}
            {inStock && (
              <div className="mt-7">
                <label
                  htmlFor="quantity"
                  className="text-sm font-medium text-gray-900"
                >
                  Quantity
                </label>

                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) =>
                        Math.max(1, current - 1)
                      )
                    }
                    className="h-10 w-10 rounded-md border bg-white text-lg transition hover:bg-gray-50"
                  >
                    -
                  </button>

                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    max={product.stock_quantity}
                    value={quantity}
                    onChange={(event) =>
                      handleQuantityChange(event.target.value)
                    }
                    className="h-10 w-20 rounded-md border bg-white text-center outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((current) =>
                        Math.min(
                          Number(product.stock_quantity),
                          current + 1
                        )
                      )
                    }
                    className="h-10 w-10 rounded-md border bg-white text-lg transition hover:bg-gray-50"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
  <button
    type="button"
    disabled={!inStock}
    onClick={handleAddToCart}
    className={[
      'flex items-center justify-center gap-2 rounded-md px-5 py-3',
      'font-medium transition-colors',
      !inStock
        ? 'cursor-not-allowed bg-gray-200 text-gray-400'
        : added
          ? 'bg-green-600 text-white'
          : 'bg-gray-900 text-white hover:bg-gray-800',
    ].join(' ')}
  >
    <ShoppingCart className="h-5 w-5" />

    {added ? 'Added to Cart!' : 'Add to Cart'}
  </button>

  <button
    type="button"
    disabled={!inStock}
    onClick={() => {
      handleAddToCart()
      navigate('/cart')
    }}
    className={[
      'rounded-md px-5 py-3 font-medium text-white transition-colors',
      !inStock
        ? 'cursor-not-allowed bg-gray-300'
        : 'bg-red-600 hover:bg-red-700',
    ].join(' ')}
  >
    Buy Now
  </button>
</div>

<div className="mt-3">
  {/* Sprint 3: carry this product + chosen quantity into the quote form */}
  <Link
    to="/quote"
    state={{ items: [{ ...product, quantity }] }}
    className="flex w-full items-center justify-center rounded-md border border-gray-300 bg-white px-5 py-3 font-medium transition-colors hover:bg-gray-50"
  >
    Request a Quote
  </Link>
</div>

{/* Related Products */}
{relatedProducts.length > 0 && (
  <section className="mx-auto mt-20 w-full max-w-6xl">
    <h2 className="text-4xl font-bold tracking-tight text-gray-900">
      Related Products
    </h2>

    <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {relatedProducts.slice(0, 3).map((relatedProduct) => {
        const relatedPrice =
          relatedProduct.on_sale &&
          relatedProduct.sale_price
            ? Number(relatedProduct.sale_price)
            : Number(relatedProduct.price)

        return (
          <Link
            key={relatedProduct.product_id}
            to={`/products/${relatedProduct.product_id}`}
            className="group block overflow-hidden rounded-[18px] border border-gray-200 bg-white transition-shadow duration-300 hover:shadow-lg"
          >
            {/* Product image */}
            <div className="h-[214px] w-full overflow-hidden bg-gray-100">
              <img
                src={
                  relatedProduct.image_url ||
                  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect width="400" height="300" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" font-family="sans-serif" font-size="14" fill="%239ca3af" text-anchor="middle"%3ENo Image%3C/text%3E%3C/svg%3E'
                }
                alt={relatedProduct.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>

            {/* Product information */}
            <div className="px-[22px] pb-7 pt-6">
              <h3 className="text-[22px] font-semibold leading-tight text-gray-900">
                {relatedProduct.name}
              </h3>

              <div className="mt-5">
                {relatedProduct.on_sale &&
                relatedProduct.sale_price ? (
                  <div className="flex items-baseline gap-3">
                    <span className="text-[27px] font-medium leading-none text-red-600">
                      R{relatedPrice.toFixed(2)}
                    </span>

                    <span className="text-base text-gray-400 line-through">
                      R{Number(relatedProduct.price).toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[27px] font-medium leading-none text-red-600">
                    R{relatedPrice.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  </section>
)}
          </div>
        </div>
      </div>
    </div>
  )
}

// Title: Web Storage API
// Author: MDN
// Date: (N/A)
// Version: 1
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API