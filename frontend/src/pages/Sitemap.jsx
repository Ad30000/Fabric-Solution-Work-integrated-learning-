// src/pages/Sitemap.jsx
// Human-readable site map (linked in the footer). Search engines use the
// XML version at /sitemap.xml, which robots.txt points to.
import { Link } from 'react-router-dom'
import usePageTitle from '../lib/usePageTitle'

const SITEMAP_SECTIONS = [
  {
    heading: 'Shop',
    links: [
      { to: '/', label: 'Home' },
      { to: '/products', label: 'All products' },
      { to: '/products?category=fabrics', label: 'Fabrics' },
      { to: '/products?category=leather', label: 'Leather' },
      { to: '/products?category=staples', label: 'Staples & fasteners' },
      { to: '/products?category=tools', label: 'Tools' },
      { to: '/cart', label: 'Cart' },
    ],
  },
  {
    heading: 'Customer service',
    links: [
      { to: '/quote', label: 'Request a quote' },
      { to: '/track-order', label: 'Track your order' },
      { to: '/privacy/request', label: 'Privacy request (POPIA)' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { to: '/terms', label: 'Terms of Service' },
      { to: '/privacy', label: 'Privacy Policy' },
    ],
  },
]

export default function Sitemap() {
  usePageTitle('Sitemap')
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-2 text-3xl font-bold text-gray-900">Sitemap</h1>
      <p className="mb-8 text-gray-600">
        Every page on our website in one place. Search engines can use our{' '}
        <a href="/sitemap.xml" className="text-red-600 underline">XML sitemap</a>.
      </p>
      <div className="grid gap-8 sm:grid-cols-3">
        {SITEMAP_SECTIONS.map((section) => (
          <nav key={section.heading} aria-label={section.heading}>
            <h2 className="mb-3 text-lg font-semibold text-gray-900">{section.heading}</h2>
            <ul className="space-y-2">
              {section.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-gray-600 hover:text-red-600 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </div>
  )
}

// References
//
// Title: sitemaps.org - Protocol
// Author: sitemaps.org
// Date: 21 November 2016
// Version: Sitemap protocol 0.9
// Availability: https://www.sitemaps.org/protocol.html
