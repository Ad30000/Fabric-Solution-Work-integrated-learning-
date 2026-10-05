import { describe, expect, test } from 'vitest'
import { apiUrl } from '../api'

describe('apiFetch base URL', () => {
  test('never points the live site at localhost', () => {
    expect(apiUrl('/api/orders')).not.toMatch(/localhost/)
    expect(apiUrl('/api/orders')).toMatch(/\/api\/orders$/)
  })

  test('does not double up the /api prefix', () => {
    expect(apiUrl('/api/orders')).not.toMatch(/\/api\/api\//)
    expect(apiUrl('/orders')).toMatch(/\/api\/orders$/)
  })
})
