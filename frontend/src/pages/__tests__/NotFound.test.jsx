import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import NotFound from '../NotFound'

describe('404 page', () => {
  test('unknown URLs show a helpful page instead of a blank screen', () => {
    render(
      <MemoryRouter initialEntries={['/this-page-does-not-exist']}>
        <Routes>
          <Route path="/" element={<p>home</p>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /browse products/i })).toHaveAttribute('href', '/products')
    expect(document.title).toBe('Page Not Found | KZN Fasteners & Fabrics')
  })
})
