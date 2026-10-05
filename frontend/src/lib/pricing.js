// src/lib/pricing.js
// Same rule as backend/src/services/pricing.cjs: the sale price applies when
// the product is On Sale and the sale price is above 0 and below the normal price.
export function isOnSale(product) {
  const price = Number(product?.price)
  const sale = Number(product?.sale_price)
  return Boolean(product?.on_sale) && Number.isFinite(sale) && sale > 0 && sale < price
}

export function effectivePrice(product) {
  return isOnSale(product) ? Number(product.sale_price) : Number(product?.price)
}
