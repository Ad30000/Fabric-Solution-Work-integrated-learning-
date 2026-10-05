// src/components/ConsentCheckbox.jsx
// POPIA consent + acceptance of the Terms, required before personal
// information is submitted (checkout and quote forms).
import { Link } from 'react-router-dom'

export default function ConsentCheckbox({ id, checked, onChange, required = false }) {
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        required={required}
        className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 accent-red-600"
      />
      <label htmlFor={id} className="text-sm text-gray-700">
        I agree to the{' '}
        <Link to="/terms" target="_blank" className="font-medium text-red-600 underline">
          Terms &amp; Conditions
        </Link>{' '}
        and consent to KZN Fasteners &amp; Fabrics processing my personal
        information as described in the{' '}
        <Link to="/privacy" target="_blank" className="font-medium text-red-600 underline">
          Privacy Policy
        </Link>
        . <span className="text-red-500">*</span>
      </label>
    </div>
  )
}

// References (Sprint 4 updates)
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
