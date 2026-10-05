import { beforeEach, describe, expect, test } from 'vitest'
import { effectivePrice, isOnSale } from '../pricing'
import { addToStoredCart } from '../cart'

describe('sale prices', () => {
  beforeEach(() => localStorage.clear())

  test('the cart stores the sale price (and the normal price to show crossed out)', () => {
    addToStoredCart({ product_id: 1, name: 'Velvet', price: '299.99', sale_price: '249.99', on_sale: true, stock_quantity: 5 }, 1)
    const [line] = JSON.parse(localStorage.getItem('kzn_cart'))
    expect(line.price).toBe(249.99)
    expect(line.original_price).toBe(299.99)
  })

  test('without a valid sale the normal price is used', () => {
    expect(isOnSale({ price: '100', sale_price: '0.00', on_sale: true })).toBe(false)
    expect(isOnSale({ price: '100', sale_price: '80', on_sale: false })).toBe(false)
    expect(effectivePrice({ price: '100', sale_price: '80', on_sale: true })).toBe(80)
    expect(effectivePrice({ price: '100', sale_price: null, on_sale: true })).toBe(100)
  })
})
