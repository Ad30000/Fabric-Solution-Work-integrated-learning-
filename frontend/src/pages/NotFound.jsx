// src/pages/NotFound.jsx
// Shown for any URL that doesn't match a page (previously a blank screen)
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import usePageTitle from '../lib/usePageTitle'

export default function NotFound() {
  usePageTitle('Page Not Found')

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
        <Search className="h-10 w-10 text-red-600" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wide text-red-600">404</p>
      <h1 className="mt-2 text-3xl font-bold text-gray-900">Page not found</h1>
      <p className="mt-3 max-w-md text-gray-500">
        Sorry, we couldn&apos;t find that page. It may have moved, or the link
        may be incorrect.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/products" className="rounded-md bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700">
          Browse Products
        </Link>
        <Link to="/" className="rounded-md border border-gray-300 px-6 py-3 font-semibold text-gray-700 transition hover:bg-gray-50">
          Back to Home
        </Link>
      </div>
    </div>
  )
}
