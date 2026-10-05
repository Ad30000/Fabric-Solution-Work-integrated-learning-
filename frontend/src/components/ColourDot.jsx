// Small round colour swatch shown next to a colour name
export default function ColourDot({ hex, size = 'h-3.5 w-3.5' }) {
  if (!hex) return null
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full border border-gray-300 ${size}`}
      style={{ backgroundColor: hex }}
    />
  )
}
