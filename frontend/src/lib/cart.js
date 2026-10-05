// src/lib/cart.js
// Shared cart helpers. A cart line is one product in one colour, so the same
// fabric in Navy and in Red are two separate lines.
import { effectivePrice, isOnSale } from './pricing'

export const CART_KEY = 'kzn_cart'

export const cartKey = (item) => `${item.product_id}:${item.variant_id || 0}`

// Active colours of a product, in the admin's order
export const productColours = (product) =>
  Array.isArray(product?.variants) ? product.variants : []

export const hasColours = (product) => productColours(product).length > 0

// "Velvet (Navy)" - used in lists, messages and WhatsApp text
export const lineLabel = (item) =>
  item.color_name ? `${item.name} (${item.color_name})` : item.name

/**
 * Add a product (optionally in one colour) to the cart in localStorage and
 * tell CartContext to reload. Quantity is capped at the available stock.
 * Returns the new quantity of that line.
 */
export function addToStoredCart(product, quantity = 1, variant = null) {
  let cart = []
  try {
    cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
  } catch {
    cart = []
  }

  const stock = Number(variant ? variant.stock_quantity : product.stock_quantity)
  const line = {
    product_id: product.product_id,
    variant_id: variant?.variant_id || null,
    color_name: variant?.color_name || null,
    color_hex: variant?.color_hex || null,
    name: product.name,
    price: effectivePrice(product), // sale price when on sale
    original_price: isOnSale(product) ? Number(product.price) : null,
    image_url: variant?.image_url || product.image_url || null,
    category: product.Category?.name || product.category || null,
    stock_quantity: stock,
  }
  const key = cartKey(line)
  const existing = cart.find((item) => cartKey(item) === key)
  const nextQuantity = Math.min(
    (existing?.quantity || 0) + Number(quantity || 1),
    Number.isFinite(stock) && stock > 0 ? stock : Infinity
  )

  const updated = existing
    ? cart.map((item) => (cartKey(item) === key ? { ...item, ...line, quantity: nextQuantity } : item))
    : [...cart, { ...line, quantity: nextQuantity }]

  localStorage.setItem(CART_KEY, JSON.stringify(updated))
  window.dispatchEvent(new Event('cartUpdated'))
  return nextQuantity
}

// References (Sprint 4 updates)
//
// Title: Window: localStorage property - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
