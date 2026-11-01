// src/pages/PrivacyRequest.jsx
// POPIA (sections 23-25): lets a customer ask for a copy of their data, a
// correction, deletion, or to object to processing - without needing to
// write an email. The admin handles it under Admin -> Privacy requests.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, ShieldCheck } from 'lucide-react'
import { api } from '../api/client'
import usePageTitle from '../lib/usePageTitle'

const REQUEST_OPTIONS = [
  { value: 'access', label: 'Send me a copy of my personal information' },
  { value: 'correction', label: 'Correct my personal information' },
  { value: 'deletion', label: 'Delete my personal information' },
  { value: 'objection', label: 'Stop using my personal information' },
]

const inputClass =
  'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500'

export default function PrivacyRequest() {
  usePageTitle('Privacy Request')
  const [form, setForm] = useState({ request_type: 'access', name: '', email: '', details: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.request_type === 'correction' && form.details.trim().length < 5) {
      setError('Please tell us what needs to be corrected.')
      return
    }
    setSubmitting(true)
    try {
      const result = await api.createPrivacyRequest({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        details: form.details.trim(),
      })
      setReference(result.reference)
    } catch (err) {
      setError(err.message || 'We could not send your request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (reference) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <CheckCircle className="mb-5 h-14 w-14 text-green-600" strokeWidth={1.5} />
        <h1 className="mb-3 text-2xl font-bold text-gray-900">Request received</h1>
        <p className="mb-6 text-gray-600">
          Your reference is <strong>{reference}</strong>. We will respond to the email address you
          gave within 30 days, and may ask you to confirm your identity first.
        </p>
        <Link to="/" className="rounded-md bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700">
          Back to Home
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-6 flex items-center gap-3">
        <ShieldCheck className="h-8 w-8 text-red-600" strokeWidth={1.5} />
        <h1 className="text-3xl font-bold text-gray-900">Your privacy rights</h1>
      </div>
      <p className="mb-8 text-gray-600">
        Under the Protection of Personal Information Act (POPIA) you can ask what information we
        hold about you, have it corrected or deleted, or object to how we use it. See our{' '}
        <Link to="/privacy" className="text-red-600 underline">Privacy Policy</Link> for details.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-gray-200 bg-white p-6 shadow-sm" noValidate>
        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-gray-700">What would you like us to do?</legend>
          <div className="space-y-2">
            {REQUEST_OPTIONS.map((option) => (
              <label key={option.value} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="request_type"
                  value={option.value}
                  checked={form.request_type === option.value}
                  onChange={update('request_type')}
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="privacy-name" className="mb-1 block text-sm font-medium text-gray-700">Full name</label>
          <input id="privacy-name" className={inputClass} value={form.name} onChange={update('name')} required minLength={2} maxLength={100} autoComplete="name" />
        </div>

        <div>
          <label htmlFor="privacy-email" className="mb-1 block text-sm font-medium text-gray-700">
            Email address you used with us
          </label>
          <input id="privacy-email" type="email" className={inputClass} value={form.email} onChange={update('email')} required maxLength={150} autoComplete="email" />
        </div>

        <div>
          <label htmlFor="privacy-details" className="mb-1 block text-sm font-medium text-gray-700">
            Details <span className="font-normal text-gray-400">(order or quote numbers, what to correct)</span>
          </label>
          <textarea id="privacy-details" rows={4} className={inputClass} value={form.details} onChange={update('details')} maxLength={2000} />
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting || !form.name.trim() || !form.email.trim()}
          className="w-full rounded-md bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
        >
          {submitting ? 'Sending...' : 'Send request'}
        </button>
      </form>
    </div>
  )
}

// References
//
// Title: Protection of Personal Information Act 4 of 2013 (sections 23-25)
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
