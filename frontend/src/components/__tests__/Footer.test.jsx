import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Footer from '../Footer'

const renderFooter = () =>
  render(
    <MemoryRouter>
      <Footer />
    </MemoryRouter>
  )

describe('Footer contact details and legal links', () => {
  test('shows the real phone, email and address as working links', () => {
    renderFooter()

    expect(screen.getByRole('link', { name: '+27 72 136 7146' })).toHaveAttribute(
      'href',
      'tel:+27721367146'
    )
    expect(screen.getByRole('link', { name: 'sales@kznfastners.com' })).toHaveAttribute(
      'href',
      'mailto:sales@kznfastners.com'
    )

    const address = screen.getByRole('link', { name: /18 Buro Cres/ })
    expect(address).toHaveTextContent('Bonela, Durban, 4091')
    expect(address.getAttribute('href')).toMatch(/^https:\/\/www\.google\.com\/maps\/search/)

    expect(screen.getByRole('link', { name: /whatsapp us/i })).toHaveAttribute(
      'href',
      'https://wa.me/27721367146'
    )
  })

  test('links to the Terms, Privacy, privacy request and sitemap pages', () => {
    renderFooter()
    expect(screen.getByRole('link', { name: /terms of service/i })).toHaveAttribute('href', '/terms')
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: /your privacy rights/i })).toHaveAttribute('href', '/privacy/request')
    expect(screen.getByRole('link', { name: /^sitemap$/i })).toHaveAttribute('href', '/sitemap')
  })

  test('no old placeholder contact details remain', () => {
    const { container } = renderFooter()
    expect(container.textContent).not.toMatch(/12 345 6789|kznfasteners\.co\.za/)
  })
})
