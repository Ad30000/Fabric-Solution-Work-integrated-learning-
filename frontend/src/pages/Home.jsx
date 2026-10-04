import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Award,
  Package,
  ShoppingCart,
  Sparkles,
} from 'lucide-react'
import { whatsappLink } from '../lib/siteConfig'
import SlowLoadingNotice from '../components/SlowLoadingNotice'
import { getProducts } from '../api/products'
import usePageTitle from '../lib/usePageTitle'

const categoryCards = [
  {
    name: 'Fabrics',
    query: 'fabrics',
    image:
      'https://images.unsplash.com/photo-1731275539163-09b8e4f7cac2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
  },
  {
    name: 'Genuine Leather',
    query: 'leather',
    image:
      'https://images.unsplash.com/photo-1741086154510-522e68f76933?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
  },
  {
    name: 'Staples & Fasteners',
    query: 'staples',
    image:
      'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
  },
  {
    name: 'Upholstery Tools',
    query: 'tools',
    image:
      'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
  },
]

function formatPrice(value) {
  return Number(value).toFixed(2)
}

function ProductImage({ product, className = '' }) {
  if (!product.image_url) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-gray-100 ${className}`}
      >
        <Package className="h-12 w-12 text-gray-300" />
      </div>
    )
  }

  return (
    <img
      src={product.image_url}
      alt={product.name}
      className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${className}`}
    />
  )
}

function SaleProductCard({ product }) {
  const navigate = useNavigate()

  const discount = product.sale_price
    ? Math.round(
        (1 - Number(product.sale_price) / Number(product.price)) * 100
      )
    : 0

  return (
    <div
      role="article"
      aria-label={`View details for ${product.name}`}
      tabIndex={0}
      onClick={() => navigate(`/products/${product.product_id}`)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          navigate(`/products/${product.product_id}`)
        }
      }}
      className="group cursor-pointer rounded-lg border bg-white transition-all duration-300 hover:-translate-y-2 hover:border-red-300 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-lg bg-gray-100">
        <ProductImage product={product} />

        <span className="absolute right-2 top-2 rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white">
          SALE
        </span>
      </div>

      <div className="p-4">
        <h3 className="mb-2 text-lg font-semibold">{product.name}</h3>

        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-red-600">
            R{formatPrice(product.sale_price)}
          </span>

          <span className="text-sm text-gray-400 line-through">
            R{formatPrice(product.price)}
          </span>

          <span className="text-xs font-medium text-green-600">
            {discount}% off
          </span>
        </div>

        <div onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="w-full rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            onClick={() =>
              navigate(`/products/${product.product_id}`)
            }
          >
            View Details
          </button>
        </div>
      </div>
    </div>
  )
}

function FeaturedProductCard({ product }) {
  const navigate = useNavigate()

  const inStock = Number(product.stock_quantity) > 0

  const displayPrice =
    product.on_sale && product.sale_price
      ? Number(product.sale_price)
      : Number(product.price)

  return (
    <div
      role="article"
      aria-label={`View details for ${product.name}`}
      tabIndex={0}
      onClick={() => navigate(`/products/${product.product_id}`)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          navigate(`/products/${product.product_id}`)
        }
      }}
      className="group cursor-pointer rounded-lg border bg-white transition-all duration-300 hover:-translate-y-2 hover:border-red-300 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-lg bg-gray-100">
        <ProductImage
          product={product}
          className={!inStock ? 'grayscale' : ''}
        />

        {!inStock && (
          <span className="absolute right-2 top-2 rounded-md bg-gray-700 px-2 py-1 text-xs font-medium text-white">
            Out of Stock
          </span>
        )}

        {inStock && Number(product.stock_quantity) < 10 && (
          <span className="absolute right-2 top-2 rounded-md bg-orange-500 px-2 py-1 text-xs font-medium text-white">
            Low Stock
          </span>
        )}
      </div>

      <div className="p-4">
        <p className="mb-1 text-xs uppercase text-gray-500">
          {product.Category?.name || product.material_type || 'Product'}
        </p>

        <h3 className="mb-2 line-clamp-1 text-base font-semibold">
          {product.name}
        </h3>

        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-xl font-bold text-red-600">
            R{displayPrice.toFixed(2)}
          </span>

          {product.on_sale && product.sale_price && (
            <span className="text-sm text-gray-400 line-through">
              R{formatPrice(product.price)}
            </span>
          )}
        </div>

        <div
          className="flex gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            onClick={() =>
              navigate(`/products/${product.product_id}`)
            }
          >
            View
          </button>

          <button
            type="button"
            aria-label={
              inStock
                ? `Add ${product.name} to cart`
                : 'Out of stock'
            }
            disabled={!inStock}
            className={`flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              inStock
                ? 'bg-black text-white hover:bg-gray-800'
                : 'cursor-not-allowed bg-gray-200 text-gray-400'
            }`}
            onClick={() => {
              // Cart functionality will connect here.
              navigate(`/products/${product.product_id}`)
            }}
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  usePageTitle(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProducts() {
      try {
        const data = await getProducts()
        setProducts(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message || 'Failed to load products.')
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  const featuredProducts = useMemo(
    () => products.filter((product) => product.featured),
    [products]
  )

  const saleProducts = useMemo(
    () =>
      products.filter(
        (product) => product.on_sale && product.sale_price
      ),
    [products]
  )

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-red-600 to-black px-4 py-20 text-white">
        <div className="mx-auto max-w-6xl">
          <h1 className="mb-6 text-5xl md:text-6xl">
            KZN Fasteners &amp; Fabrics
          </h1>

          <p className="mb-8 max-w-2xl text-xl md:text-2xl">
            Your premier destination for quality fabrics, genuine leather,
            staples, and upholstery tools in KwaZulu-Natal.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link to="/products">
              <button
                type="button"
                className="inline-flex items-center rounded-md bg-white px-6 py-3 text-lg font-medium text-black transition-colors hover:bg-gray-100"
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                Shop Now
              </button>
            </Link>

            <Link to="/quote">
              <button
                type="button"
                className="rounded-md border border-white bg-transparent px-6 py-3 text-lg font-medium text-white transition-colors hover:bg-white hover:text-black"
              >
                Request a Quote
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <Package className="h-8 w-8 text-red-600" />
              </div>

              <h3 className="mb-2 text-xl">Wide Selection</h3>

              <p className="text-gray-600">
                Premium fabrics, leather, and upholstery supplies
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <Award className="h-8 w-8 text-red-600" />
              </div>

              <h3 className="mb-2 text-xl">Quality Guaranteed</h3>

              <p className="text-gray-600">
                Only the finest materials for your projects
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <Sparkles className="h-8 w-8 text-red-600" />
              </div>

              <h3 className="mb-2 text-xl">Expert Support</h3>

              <p className="text-gray-600">
                Professional advice for all your upholstery needs
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sale Products */}
      {saleProducts.length > 0 && (
        <section className="bg-red-50 px-4 py-16">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex items-center gap-3">
              <Sparkles className="h-8 w-8 text-red-600" />

              <h2 className="text-3xl">Special Offers</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {saleProducts.map((product) => (
                <SaleProductCard
                  key={product.product_id}
                  product={product}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-3xl">Featured Products</h2>

          {loading && (
            <>
              <SlowLoadingNotice />
              <p className="text-gray-500">Loading products...</p>
            </>
          )}

          {error && (
            <p className="text-red-600">
              Unable to load products: {error}
            </p>
          )}

          {!loading && !error && (
            <>
              <div className="grid gap-6 md:grid-cols-4">
                {featuredProducts.map((product) => (
                  <FeaturedProductCard
                    key={product.product_id}
                    product={product}
                  />
                ))}
              </div>

              <div className="mt-8 text-center">
                <Link to="/products">
                  <button
                    type="button"
                    className="rounded-md bg-black px-6 py-3 text-lg font-medium text-white transition-colors hover:bg-gray-800"
                  >
                    View All Products
                  </button>
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-gray-50 px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-8 text-3xl">Shop by Category</h2>

          <div className="grid gap-6 md:grid-cols-4">
            {categoryCards.map((category) => (
              <Link
                key={category.name}
                to={`/products?category=${category.query}`}
              >
                <div className="group cursor-pointer overflow-hidden rounded-lg border bg-white transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl">
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-32 w-full object-cover"
                  />

                  <div className="p-4">
                    <h3 className="text-center text-xl">
                      {category.name}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-black px-4 py-16 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-4 text-4xl">Need Expert Advice?</h2>

          <p className="mb-8 text-xl">
            Contact us for personalized recommendations and bulk order quotes
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/quote">
              <button
                type="button"
                className="rounded-md bg-red-600 px-6 py-3 text-lg font-medium text-white transition-colors hover:bg-red-700"
              >
                Request a Quote
              </button>
            </Link>

            <button
              type="button"
              className="rounded-md border border-white px-6 py-3 text-lg font-medium text-white transition-colors hover:bg-white hover:text-black"
              onClick={() => {
                window.open(
                  whatsappLink('Hello, I need assistance with upholstery supplies'),
                  '_blank',
                  'noopener,noreferrer'
                )
              }}
            >
              WhatsApp Us
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}