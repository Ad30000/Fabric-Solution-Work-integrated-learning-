// src/lib/siteConfig.js
// Single source of truth for business details shown across the site
// (footer, contact buttons, WhatsApp links, Terms and Privacy pages).
export const BUSINESS = {
  name: 'KZN Fasteners & Fabrics',
  tagline: 'Quality Upholstery Supplies',
  phoneDisplay: '+27 72 136 7146',
  phoneHref: 'tel:+27721367146',
  email: 'sales@kznfastners.com',
  // International format without "+" for wa.me links
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '27721367146',
  address: {
    street: '18 Buro Cres',
    suburb: 'Bonela',
    city: 'Durban',
    postalCode: '4091',
    country: 'South Africa',
  },
}

export const ADDRESS_LINES = [
  BUSINESS.address.street,
  `${BUSINESS.address.suburb}, ${BUSINESS.address.city}, ${BUSINESS.address.postalCode}`,
]

export const ADDRESS_ONE_LINE = `${BUSINESS.address.street}, ${BUSINESS.address.suburb}, ${BUSINESS.address.city}, ${BUSINESS.address.postalCode}`

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${ADDRESS_ONE_LINE}, ${BUSINESS.address.country}`
)}`

export const whatsappLink = (text) =>
  `https://wa.me/${BUSINESS.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`

// Date shown on the Terms and Privacy pages - update when the text changes
export const LEGAL_LAST_UPDATED = '1 November 2026'

// Logo files live in /public. logo.jpg has a black background (use it on the
// black header and on light backgrounds as a tile); logo-transparent.png is
// for dark backgrounds such as the footer.
export const LOGO = {
  src: '/logo.jpg',
  transparent: '/logo-transparent.png',
  alt: 'KZN Fasteners logo',
}
