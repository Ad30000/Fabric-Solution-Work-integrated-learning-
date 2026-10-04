// src/pages/QuoteSuccess.jsx
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle } from 'lucide-react'
import usePageTitle from '../lib/usePageTitle'

export default function QuoteSuccess() {
  usePageTitle('Quote Request Submitted')
  const [searchParams] = useSearchParams()
  const quoteId = searchParams.get('quoteId')

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
        <CheckCircle className="h-10 w-10 text-green-600" strokeWidth={1.5} />
      </div>
      <h1 className="mb-3 text-3xl font-bold text-gray-900">Quote Request Submitted!</h1>
      <p className="mb-8 max-w-md text-gray-500">
        Thank you for your quote request. We&apos;ve received your inquiry and will get back to
        you within 24 hours.
      </p>

      {quoteId && (
        <div className="mb-8 w-full max-w-sm rounded-lg border border-gray-200 bg-white px-8 py-5">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">Your Quote ID</p>
          <p className="text-2xl font-bold text-gray-900">#{quoteId}</p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to="/products" className="rounded-md bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700">
          Continue Shopping
        </Link>
        <Link to="/" className="rounded-md border border-gray-300 px-6 py-3 font-semibold text-gray-700 transition hover:bg-gray-50">
          Back to Home
        </Link>
      </div>
    </div>
  )
}
