import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Heart,
  PackageX,
  Search,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react'
import { getProducts } from '../api/products'
import SlowLoadingNotice from '../components/SlowLoadingNotice'
import usePageTitle from '../lib/usePageTitle'
import { isOnSale } from '../lib/pricing'
import { addToStoredCart, hasColours, productColours } from '../lib/cart'
import ColourDot from '../components/ColourDot'

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' font-family='sans-serif' font-size='14' fill='%239ca3af' text-anchor='middle' dominant-baseline='middle'%3ENo Image%3C/text%3E%3C/svg%3E"

const SORT_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A–Z' },
  { value: 'name-desc', label: 'Name: Z–A' },
  { value: 'stock-desc', label: 'In Stock First' },
]

function getCategoryName(product) {
  return product.Category?.name || product.material_type || 'Product'
}

function normalizeCategory(category) {
  return category
    .toLowerCase()
    .replace(/[^a-z]/g, '')
}

// eslint-disable-next-line no-unused-vars -- kept for category URL aliases
const CATEGORY_ALIASES = {
  fabrics: ['fabrics'],
  leather: ['genuineleather', 'leather'],
  staples: ['staplesfasteners', 'staples'],
  tools: ['upholsterytools', 'tools'],
}

function getDisplayPrice(product) {
  return isOnSale(product)
    ? Number(product.sale_price)
    : Number(product.price)
}

function ProductCard({
  product,
  isFavorite,
  onToggleFavorite,
}) {
  const navigate = useNavigate()

  const [imgError, setImgError] = useState(false)
  const [addingToCart, setAddingToCart] = useState(false)

  const inStock = Number(product.stock_quantity) > 0
  // eslint-disable-next-line no-unused-vars -- sale price display not wired yet
  const displayPrice = getDisplayPrice(product)

  const handleCardClick = () => {
    navigate(`/products/${product.product_id}`)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      navigate(`/products/${product.product_id}`)
    }
  }

  const colours = productColours(product)
  const needsColour = hasColours(product)

  const handleAddToCart = (event) => {
    event.stopPropagation()

    if (!inStock) {
      return
    }

    // Fabrics with colours: the customer picks the colour on the product page
    if (needsColour) {
      navigate(`/products/${product.product_id}`)
      return
    }

    addToStoredCart(product, 1)

    setAddingToCart(true)

    window.setTimeout(() => {
      setAddingToCart(false)
    }, 1200)
  }

  const handleFavorite = (event) => {
    event.stopPropagation()
    onToggleFavorite(product.product_id)
  }

  return (
    <div
      role="article"
      aria-label={`View details for ${product.name}`}
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      className={[
        'group relative cursor-pointer rounded-lg border bg-white',
        'transition-all duration-300',
        'hover:-translate-y-2 hover:border-red-300 hover:shadow-2xl',
        'focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-red-600 focus-visible:ring-offset-2',
        !inStock ? 'opacity-75' : '',
      ].join(' ')}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-lg bg-gray-100">
        <img
          src={
            imgError || !product.image_url
              ? PLACEHOLDER_IMAGE
              : product.image_url
          }
          alt={product.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
          className={[
            'h-full w-full object-cover transition-transform duration-300',
            'group-hover:scale-105',
            !inStock ? 'grayscale' : '',
          ].join(' ')}
        />

        {/* Sale badge */}
        <div className="absolute left-2 top-2">
          {isOnSale(product) && (
            <span className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white">
              SALE
            </span>
          )}
        </div>

        {/* Stock badge */}
        <div className="absolute right-2 top-2">
          {!inStock && (
            <span className="rounded-md bg-gray-700 px-2 py-1 text-xs font-medium text-white">
              Out of Stock
            </span>
          )}

          {inStock && Number(product.stock_quantity) < 10 && (
            <span className="rounded-md bg-orange-500 px-2 py-1 text-xs font-medium text-white">
              Only {product.stock_quantity} left
            </span>
          )}
        </div>

        {/* Favourite */}
        <button
          type="button"
          aria-label={
            isFavorite
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isFavorite}
          onClick={handleFavorite}
          className={[
            'absolute bottom-2 right-2 rounded-full bg-white/90 p-1.5 shadow',
            'transition-all duration-150 hover:scale-110',
            'focus-visible:outline-none focus-visible:ring-2',
            'focus-visible:ring-red-600',
            isFavorite
              ? 'text-red-600'
              : 'text-gray-400 hover:text-red-500',
          ].join(' ')}
        >
          <Heart
            className="h-4 w-4"
            fill={isFavorite ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="mb-1 text-xs uppercase tracking-wide text-gray-500">
          {getCategoryName(product)}
        </p>

        <h3 className="mb-1 line-clamp-2 text-base font-semibold leading-snug">
          {product.name}
        </h3>

        <p className="mb-3 line-clamp-2 text-sm text-gray-500">
          {product.description || 'Quality upholstery supply.'}
        </p>

        {colours.length > 0 && (
          <div className="mb-3 flex items-center gap-1.5" aria-label={`Available in ${colours.length} colours`}>
            {colours.slice(0, 6).map((colour) => (
              <span key={colour.variant_id} title={colour.color_name}>
                {colour.color_hex ? (
                  <ColourDot hex={colour.color_hex} size="h-4 w-4" />
                ) : null}
              </span>
            ))}
            <span className="text-xs text-gray-500">
              {colours.length} colour{colours.length === 1 ? '' : 's'}
            </span>
          </div>
        )}

        {/* Price */}
        <div className="mb-2">
          {isOnSale(product) ? (
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-bold text-red-600">
                R{Number(product.sale_price).toFixed(2)}
              </span>

              <span className="text-sm text-gray-400 line-through">
                R{Number(product.price).toFixed(2)}
              </span>

              <span className="text-xs font-medium text-green-600">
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
            <span className="text-xl font-bold text-red-600">
              R{Number(product.price).toFixed(2)}
            </span>
          )}
        </div>

        {/* Stock */}
        <div className="mb-3 text-xs">
          {inStock ? (
            <span className="text-green-600">
              In Stock ({product.stock_quantity} available)
            </span>
          ) : (
            <span className="font-medium text-red-600">
              Out of Stock
            </span>
          )}
        </div>

        {/* Actions */}
        <div
          className="flex gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              navigate(`/products/${product.product_id}`)
            }
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            View Details
          </button>

          <button
            type="button"
            aria-label={
              !inStock
                ? `${product.name} is out of stock`
                : needsColour
                  ? `Choose a colour for ${product.name}`
                  : `Add ${product.name} to cart`
            }
            disabled={!inStock}
            onClick={handleAddToCart}
            className={[
              'flex items-center justify-center gap-1.5 rounded-md px-3 py-2',
              'text-sm font-medium transition-all duration-200',
              'focus-visible:outline-none focus-visible:ring-2',
              'focus-visible:ring-red-600',
              addingToCart
                ? 'scale-95 bg-green-600 text-white'
                : inStock
                  ? 'bg-black text-white hover:bg-gray-800'
                  : 'cursor-not-allowed bg-gray-200 text-gray-400',
            ].join(' ')}
          >
            <ShoppingCart className="h-4 w-4" />

            {addingToCart && (
              <span className="text-xs">Added!</span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <div className="h-48 animate-pulse bg-gray-200" />

      <div className="space-y-3 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-gray-200" />
        <div className="h-5 w-full animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
        <div className="h-7 w-24 animate-pulse rounded bg-gray-200" />

        <div className="flex gap-2 pt-1">
          <div className="h-9 flex-1 animate-pulse rounded bg-gray-200" />
          <div className="h-9 w-12 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    </div>
  )
}

export default function Products() {
  usePageTitle('Products')
  const [searchParams, setSearchParams] = useSearchParams()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchInput, setSearchInput] = useState(
    searchParams.get('q') || ''
  )

  const [favorites, setFavorites] = useState(() => {
    try {
      return new Set(
        JSON.parse(
          localStorage.getItem('kzn_favorites') || '[]'
        )
      )
    } catch {
      return new Set()
    }
  })

  const searchQuery = searchParams.get('q') || ''
  const categoryFilter =
    searchParams.get('category') || 'all'
  const priceRange = searchParams.get('price') || 'all'
  const sortOrder = searchParams.get('sort') || 'default'

  /* Load products */
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true)
        setError('')

        const data = await getProducts()

        setProducts(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(
          err.message || 'Unable to load products.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  /* Keep search input synchronized with URL */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearchInput(searchQuery)
  }, [searchQuery])

  /* Debounced search */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)

          if (searchInput.trim()) {
            next.set('q', searchInput.trim())
          } else {
            next.delete('q')
          }

          return next
        },
        { replace: true }
      )
    }, 300)

    return () => window.clearTimeout(timer)
  }, [searchInput, setSearchParams])

  /* Persist favourites */
  useEffect(() => {
    localStorage.setItem(
      'kzn_favorites',
      JSON.stringify([...favorites])
    )
  }, [favorites])

  function updateParam(key, value) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)

        if (
          !value ||
          value === 'all' ||
          value === 'default'
        ) {
          next.delete(key)
        } else {
          next.set(key, value)
        }

        return next
      },
      { replace: true }
    )
  }

  function toggleFavorite(id) {
    setFavorites((previous) => {
      const next = new Set(previous)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })
  }

  const filteredProducts = useMemo(() => {
  let result = products.filter((product) => {
    const search = searchQuery.toLowerCase()

    const matchesSearch =
      !search ||
      product.name?.toLowerCase().includes(search) ||
      product.description
        ?.toLowerCase()
        .includes(search) ||
      product.material_type
        ?.toLowerCase()
        .includes(search)

    const categoryName = normalizeCategory(
      product.Category?.name || ''
    )

    const materialType = normalizeCategory(
      product.material_type || ''
    )

    const matchesCategory =
      categoryFilter === 'all' ||
      (categoryFilter === 'fabrics' &&
        (
          categoryName === 'fabrics' ||
          materialType === 'cotton'
        )) ||
      (categoryFilter === 'leather' &&
        (
          categoryName === 'genuineleather' ||
          categoryName === 'leather' ||
          materialType === 'leather'
        )) ||
      (categoryFilter === 'staples' &&
        (
          categoryName === 'staplesfasteners' ||
          categoryName === 'staples'
        )) ||
      (categoryFilter === 'tools' &&
        (
          categoryName === 'upholsterytools' ||
          categoryName === 'tools'
        ))

    const price = getDisplayPrice(product)

    let matchesPrice = true

    if (priceRange === '0-200') {
      matchesPrice = price <= 200
    } else if (priceRange === '200-500') {
      matchesPrice = price > 200 && price <= 500
    } else if (priceRange === '500+') {
      matchesPrice = price > 500
    }

    return (
      matchesSearch &&
      matchesCategory &&
      matchesPrice
    )
  })

    switch (sortOrder) {
      case 'price-asc':
        result = [...result].sort(
          (a, b) =>
            getDisplayPrice(a) - getDisplayPrice(b)
        )
        break

      case 'price-desc':
        result = [...result].sort(
          (a, b) =>
            getDisplayPrice(b) - getDisplayPrice(a)
        )
        break

      case 'name-asc':
        result = [...result].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
        break

      case 'name-desc':
        result = [...result].sort((a, b) =>
          b.name.localeCompare(a.name)
        )
        break

      case 'stock-desc':
        result = [...result].sort(
          (a, b) =>
            Number(b.stock_quantity > 0) -
            Number(a.stock_quantity > 0)
        )
        break

      default:
        break
    }

    return result
  }, [
    products,
    searchQuery,
    categoryFilter,
    priceRange,
    sortOrder,
  ])

  const hasActiveFilters =
    searchQuery ||
    categoryFilter !== 'all' ||
    priceRange !== 'all' ||
    sortOrder !== 'default'

  function clearFilters() {
    setSearchInput('')
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <h1 className="mb-2 text-4xl font-bold">
          Product Catalogue
        </h1>

        <p className="mb-8 text-gray-500">
          Browse our full range of fabrics, leather,
          fasteners and upholstery tools.
        </p>

        {/* Filters */}
        <div className="mb-8 rounded-lg border bg-white">
          <div className="p-6">
            <div className="grid gap-4 md:grid-cols-4">
              {/* Search */}
              <div className="md:col-span-2">
                <label
                  htmlFor="search"
                  className="text-sm font-medium"
                >
                  Search Products
                </label>

                <div className="relative mt-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                  <input
                    id="search"
                    type="text"
                    placeholder="Search by name or description..."
                    value={searchInput}
                    onChange={(event) =>
                      setSearchInput(event.target.value)
                    }
                    className="h-10 w-full rounded-md border border-transparent bg-gray-100 pl-10 pr-3 text-sm outline-none transition focus:border-red-300 focus:ring-2 focus:ring-red-100"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label
                  htmlFor="category"
                  className="text-sm font-medium"
                >
                  Category
                </label>

                <select
                  id="category"
                  value={categoryFilter}
                  onChange={(event) =>
                    updateParam(
                      'category',
                      event.target.value
                    )
                  }
                  className="mt-1 h-10 w-full rounded-md border border-transparent bg-gray-100 px-3 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
                >
                  <option value="all">
                    All Categories
                  </option>
                  <option value="fabrics">
                    Fabrics
                  </option>
                  <option value="leather">
                    Genuine Leather
                  </option>
                  <option value="staples">
                    Staples &amp; Fasteners
                  </option>
                  <option value="tools">
                    Upholstery Tools
                  </option>
                </select>
              </div>

              {/* Price */}
              <div>
                <label
                  htmlFor="price"
                  className="text-sm font-medium"
                >
                  Price Range
                </label>

                <select
                  id="price"
                  value={priceRange}
                  onChange={(event) =>
                    updateParam(
                      'price',
                      event.target.value
                    )
                  }
                  className="mt-1 h-10 w-full rounded-md border border-transparent bg-gray-100 px-3 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
                >
                  <option value="all">All Prices</option>
                  <option value="0-200">
                    R0 – R200
                  </option>
                  <option value="200-500">
                    R200 – R500
                  </option>
                  <option value="500+">R500+</option>
                </select>
              </div>
            </div>

            {/* Sort */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-gray-500" />

                <label
                  htmlFor="sort"
                  className="text-sm font-medium"
                >
                  Sort by
                </label>

                <select
                  id="sort"
                  value={sortOrder}
                  onChange={(event) =>
                    updateParam(
                      'sort',
                      event.target.value
                    )
                  }
                  className="h-9 w-48 rounded-md border border-transparent bg-gray-100 px-3 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-md px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 hover:text-red-700"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Results count */}
        {!loading && !error && (
          <div className="mb-4">
            <p className="text-sm text-gray-500">
              Showing{' '}
              <span className="font-semibold text-gray-800">
                {filteredProducts.length}
              </span>{' '}
              {filteredProducts.length === 1
                ? 'product'
                : 'products'}
              {hasActiveFilters &&
                ' matching your filters'}
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-8 text-center">
            <p className="font-medium text-red-700">
              Unable to load products
            </p>

            <p className="mt-2 text-sm text-red-600">
              {error}
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && !error && <SlowLoadingNotice />}
        {loading && !error && (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading &&
          !error &&
          filteredProducts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <PackageX className="mb-4 h-16 w-16 text-gray-300" />

              <h2 className="mb-2 text-xl font-semibold text-gray-700">
                No products found
              </h2>

              <p className="mb-6 max-w-xs text-gray-500">
                We couldn&apos;t find anything matching
                your current filters. Try adjusting your
                search or clear all filters.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="rounded-md bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700"
              >
                Clear Filters
              </button>
            </div>
          )}

        {/* Product grid */}
        {!loading &&
          !error &&
          filteredProducts.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.product_id}
                  product={product}
                  isFavorite={favorites.has(
                    product.product_id
                  )}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
      </div>
    </div>
  )
}

// Title: Web Storage API
// Author: MDN
// Date: (N/A)
// Version: 1
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API