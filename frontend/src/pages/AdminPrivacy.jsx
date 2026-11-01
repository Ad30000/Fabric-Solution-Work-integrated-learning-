// src/pages/AdminPrivacy.jsx
// POPIA data-subject requests: download a person's data (access), remove it
// (deletion) and record the outcome so there is proof each was answered.
import { useEffect, useState } from 'react'
import { Download, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { api } from '../api/client'
import AdminLayout, { Notice } from '../components/AdminLayout'

const STATUSES = ['New', 'In progress', 'Completed', 'Rejected']
const TYPE_LABEL = {
  access: 'Copy of data',
  correction: 'Correction',
  deletion: 'Deletion',
  objection: 'Objection',
}
const STATUS_STYLE = {
  New: 'bg-blue-50 text-blue-700',
  'In progress': 'bg-yellow-50 text-yellow-800',
  Completed: 'bg-green-50 text-green-700',
  Rejected: 'bg-gray-100 text-gray-600',
}
const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-ZA') : '—')

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default function AdminPrivacy() {
  const [requests, setRequests] = useState([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState(null)

  const fetchRequests = (status) =>
    api
      .privacyRequests(status)
      .then((result) => setRequests(result.requests || []))
      .catch((err) => setNotice({ type: 'error', text: err.message || 'Unable to load privacy requests' }))
      .finally(() => setLoading(false))

  useEffect(() => {
    fetchRequests(filter)
  }, [filter])

  const reload = async () => {
    setLoading(true)
    await fetchRequests(filter)
  }

  const run = async (id, action, success) => {
    setBusyId(id)
    try {
      const result = await action()
      setNotice({ type: 'success', text: success(result) })
      await fetchRequests(filter)
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Action failed' })
    } finally {
      setBusyId(null)
    }
  }

  const changeStatus = (request, status) =>
    run(request.request_id, () => api.updatePrivacyRequest(request.request_id, status), () => `${request.reference} marked ${status}`)

  const exportData = (request) =>
    run(
      request.request_id,
      async () => {
        const data = await api.exportPrivacyData(request.request_id)
        downloadJson(`${request.reference}-data.json`, data)
        return data
      },
      (data) => `Downloaded ${data.orders?.length || 0} order(s) and ${data.quotes?.length || 0} quote(s) for ${request.email}`
    )

  const eraseData = (request) => {
    if (!window.confirm(`Remove the personal details of ${request.email}? This cannot be undone.`)) return
    run(request.request_id, () => api.erasePrivacyData(request.request_id), (result) => result.note)
  }

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 flex items-center gap-2 text-2xl font-bold text-gray-900">
            <ShieldCheck className="h-6 w-6 text-red-600" /> Privacy Requests
          </h1>
          <p className="text-sm text-gray-500">POPIA requests from customers. Respond within 30 days.</p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="privacy-filter" className="sr-only">Filter by status</label>
          <select
            id="privacy-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">Loading requests...</p>
        ) : requests.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">No privacy requests.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {requests.map((request) => (
              <li key={request.request_id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">
                      {request.reference} · {TYPE_LABEL[request.request_type] || request.request_type}
                    </p>
                    <p className="text-sm text-gray-600">{request.name} · {request.email}</p>
                    <p className="text-xs text-gray-400">Received {formatDate(request.created_at)}</p>
                    {request.details && <p className="mt-2 text-sm text-gray-700">{request.details}</p>}
                    {request.admin_note && (
                      <p className="mt-2 text-sm text-gray-500"><strong>Note:</strong> {request.admin_note}</p>
                    )}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[request.status] || ''}`}>
                    {request.status}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${request.request_id}`}>Status for {request.reference}</label>
                  <select
                    id={`status-${request.request_id}`}
                    value={request.status}
                    disabled={busyId === request.request_id}
                    onChange={(e) => changeStatus(request, e.target.value)}
                    className="rounded-md border border-gray-300 px-2 py-1 text-sm"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => exportData(request)}
                    disabled={busyId === request.request_id}
                    className="flex items-center gap-1 rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" /> Download data
                  </button>
                  {['deletion', 'objection'].includes(request.request_type) && request.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => eraseData(request)}
                      disabled={busyId === request.request_id}
                      className="flex items-center gap-1 rounded-md bg-red-600 px-3 py-1 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" /> Erase personal data
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdminLayout>
  )
}

// References
//
// Title: URL: createObjectURL() static method - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static
