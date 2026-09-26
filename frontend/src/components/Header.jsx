const links = [
  ['#/', 'Home'],
  ['#/catalogue', 'Catalogue'],
  ['#/quote', 'Request Quote'],
  ['#/track', 'Track Order'],
  ['#/admin', 'Admin'],
]

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-brand-navy/10 bg-brand-sand/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
        <a href="#/" className="text-lg font-bold tracking-tight text-brand-navy">
          KZN Fasteners &amp; Fabrics
        </a>
        <nav className="flex flex-wrap gap-2 text-sm font-medium">
          {links.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-3 py-2 text-brand-navy/75 transition hover:bg-white hover:text-brand-navy"
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
