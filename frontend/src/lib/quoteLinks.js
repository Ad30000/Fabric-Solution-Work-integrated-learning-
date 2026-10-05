// src/lib/quoteLinks.js
// Shared helpers for WhatsApp/email quote messages (Sprint 3)
import { BUSINESS } from './siteConfig'
import { lineLabel } from './cart'

export const WHATSAPP_NUMBER = BUSINESS.whatsappNumber

// Customer → business: pre-filled WhatsApp quote request
export function buildWhatsAppQuoteLink({ form, items, quoteId }) {
  const itemsList = items
    .map((item) => `- ${lineLabel(item)} (Qty: ${item.quantity})`)
    .join('\n')

  const message = [
    "Hello, I'd like to request a quote:",
    '',
    `Customer: ${form.name}`,
    `Phone: ${form.phone}`,
    `Email: ${form.email || 'Not supplied'}`,
    '',
    'Items:',
    itemsList,
    '',
    `Message: ${form.message || 'N/A'}`,
    ...(quoteId ? ['', `Quote ID: ${quoteId}`] : []),
  ].join('\n')

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

// Business → customer: priced quote (used for both email and WhatsApp)
export function buildQuoteMessage(quote) {
  const items = (quote.QuoteItems || [])
    .map((item) => `- ${lineLabel({ name: item.Product?.name || 'Product', color_name: item.color_name })} (Qty: ${item.quantity})`)
    .join('\n')
  return [
    `Quote #${quote.quote_id} - KZN Fasteners & Fabrics`,
    '',
    `Hi ${quote.name},`,
    '',
    'Thank you for your quote request.',
    '',
    'Items:',
    items,
    '',
    quote.admin_price
      ? `Quoted Price: R${Number(quote.admin_price).toFixed(2)}`
      : 'Pricing is being finalised.',
    '',
    'Please contact us if you have any questions.',
  ].join('\n')
}

// South African local number → international format for wa.me links
export function toWhatsAppNumber(raw) {
  return String(raw || '').replace(/\D/g, '').replace(/^0/, '27')
}
