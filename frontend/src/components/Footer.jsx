import { Link } from 'react-router-dom'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import {
  ADDRESS_LINES,
  BUSINESS,
  LOGO,
  MAPS_URL,
  whatsappLink,
} from '../lib/siteConfig'
import { analyticsConfigured, resetConsent } from '../lib/analytics'

const linkClass = 'text-[16px] text-gray-400 transition-colors hover:text-white'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-[#111827] text-white">
      <div className="mx-auto max-w-[1780px] px-6 pb-10 pt-12 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Company */}
          <div>
            <img
              src={LOGO.transparent}
              alt={LOGO.alt}
              width="190"
              height="168"
              loading="lazy"
              className="mb-4 h-20 w-auto"
            />
            <h2 className="text-[20px] font-semibold">{BUSINESS.name}</h2>

            <p className="mt-5 max-w-[340px] text-[16px] leading-6 text-gray-400">
              Your trusted supplier of quality upholstery materials, fabrics,
              and tools.
            </p>
          </div>

          {/* Quick Links */}
          <nav aria-label="Quick links">
            <h2 className="text-[20px] font-semibold">Quick Links</h2>

            <div className="mt-5 flex flex-col gap-3">
              <Link to="/products" className={linkClass}>
                Products
              </Link>
              <Link to="/quote" className={linkClass}>
                Request Quote
              </Link>
              <Link to="/track-order" className={linkClass}>
                Track Order
              </Link>
            </div>
          </nav>

          {/* Categories */}
          <nav aria-label="Product categories">
            <h2 className="text-[20px] font-semibold">Categories</h2>

            <div className="mt-5 flex flex-col gap-3">
              <Link to="/products?category=fabrics" className={linkClass}>
                Fabrics
              </Link>
              <Link to="/products?category=leather" className={linkClass}>
                Leather
              </Link>
              <Link to="/products?category=staples" className={linkClass}>
                Staples
              </Link>
              <Link to="/products?category=tools" className={linkClass}>
                Tools
              </Link>
            </div>
          </nav>

          {/* Contact */}
          <div>
            <h2 className="text-[20px] font-semibold">Contact Us</h2>

            <address className="mt-5 flex flex-col gap-3 not-italic">
              <a href={BUSINESS.phoneHref} className={`${linkClass} flex items-center gap-2`}>
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                {BUSINESS.phoneDisplay}
              </a>

              <a
                href={`mailto:${BUSINESS.email}`}
                className={`${linkClass} flex items-center gap-2 break-all`}
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                {BUSINESS.email}
              </a>

              <a
                href={MAPS_URL}
                target="_blank"
                rel="noreferrer"
                className={`${linkClass} flex items-start gap-2`}
              >
                <MapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {ADDRESS_LINES.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </a>

              <a
                href={whatsappLink()}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-[16px] font-medium text-green-500 transition-colors hover:text-green-400"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                WhatsApp Us
              </a>
            </address>
          </div>
        </div>

        <div className="mt-12 border-t border-gray-700/60" />

        <div className="flex flex-col items-center gap-4 pt-9 text-center md:flex-row md:justify-between md:text-left">
          <p className="text-[15px] text-gray-400">
            © {year} {BUSINESS.name}. All rights reserved.
          </p>

          <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
            <Link to="/terms" className="text-gray-400 transition-colors hover:text-white">
              Terms of Service
            </Link>
            <Link to="/privacy" className="text-gray-400 transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/privacy/request" className="text-gray-400 transition-colors hover:text-white">
              Your Privacy Rights
            </Link>
            <Link to="/sitemap" className="text-gray-400 transition-colors hover:text-white">
              Sitemap
            </Link>
            {analyticsConfigured() && (
              <button
                type="button"
                onClick={resetConsent}
                className="text-gray-400 transition-colors hover:text-white"
              >
                Cookie Settings
              </button>
            )}
          </nav>
        </div>
      </div>
    </footer>
  )
}

// References (Sprint 4 updates)
//
// Title: Lucide for React
// Author: Lucide
// Date: (N/A)
// Version: lucide-react 1.48.0
// Availability: https://lucide.dev/guide/packages/lucide-react
//
// Title: Responsive design - Core concepts - Tailwind CSS
// Author: Tailwind Labs Inc.
// Date: (N/A)
// Version: Tailwind CSS 4.3.3
// Availability: https://tailwindcss.com/docs/responsive-design
