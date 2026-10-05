// src/services/pricing.cjs
// The price a customer actually pays: the sale price when the product is
// marked "On Sale" and has a valid sale price lower than the normal price.
// Used for checkout and quote conversion so they match what the shop shows.
function effectivePrice(product) {
  const price = Number(product?.price)
  const sale = Number(product?.sale_price)
  const onSale = product?.on_sale === true || product?.on_sale === 1 || product?.on_sale === '1'
  if (onSale && Number.isFinite(sale) && sale > 0 && sale < price) return sale
  return price
}

module.exports = { effectivePrice }
