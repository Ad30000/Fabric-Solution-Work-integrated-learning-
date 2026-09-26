export function normalisePhoneNumber(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `27${digits.slice(1)}`
  if (digits.startsWith('27')) return digits
  return digits
}

export function whatsappUrl(phone, message) {
  return `https://wa.me/${normalisePhoneNumber(phone)}?text=${encodeURIComponent(message)}`
}
