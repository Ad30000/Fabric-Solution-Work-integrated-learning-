import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Terms from '../Terms'
import Privacy from '../Privacy'

const renderPage = (Page) =>
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>
  )

describe('Legal pages', () => {
  test('Terms covers ECTA disclosure, cooling-off and CPA returns', () => {
    renderPage(Terms)
    expect(screen.getByRole('heading', { level: 1, name: 'Terms and Conditions' })).toBeInTheDocument()
    expect(document.body.textContent).toMatch(/18 Buro Cres, Bonela, Durban, 4091/)
    expect(document.body.textContent).toMatch(/seven \(7\)\s+days of receiving the goods/)
    expect(document.body.textContent).toMatch(/six \(6\)\s+months/)
    expect(document.title).toMatch(/^Terms and Conditions \|/)
  })

  test('Privacy policy covers POPIA rights and the Information Regulator', () => {
    renderPage(Privacy)
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /your rights/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'enquiries@inforegulator.org.za' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'sales@kznfastners.com' }).length).toBeGreaterThan(0)
  })
})
