import { ShoppingCart, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

export default function Header() {
  const navLinkClass = ({ isActive }) =>
    `text-[17px] font-medium transition-colors ${
      isActive
        ? 'text-red-500'
        : 'text-white hover:text-red-500'
    }`

  return (
    <header className="h-20 bg-black text-white">
      <div className="mx-auto flex h-full max-w-[1780px] items-center px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600">
            <span className="text-[17px] font-medium text-white">
              KZN
            </span>
          </div>

          <div className="leading-none">
            <div className="text-[22px] font-semibold tracking-tight text-white">
              KZN Fasteners &amp; Fabrics
            </div>

            <div className="mt-1.5 text-[14px] text-gray-400">
              Quality Upholstery Supplies
            </div>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="ml-auto flex items-center gap-7">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>

          <NavLink to="/products" className={navLinkClass}>
            Products
          </NavLink>

          <NavLink to="/quote" className={navLinkClass}>
            Request Quote
          </NavLink>

          <NavLink to="/track-order" className={navLinkClass}>
            Track Order
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="ml-12 flex items-center gap-6">
          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="text-white transition-colors hover:text-red-500"
          >
            <ShoppingCart size={22} strokeWidth={1.8} />
          </Link>

          <Link
            to="/profile"
            aria-label="Account"
            className="text-white transition-colors hover:text-red-500"
          >
            <UserRound size={21} strokeWidth={1.8} />
          </Link>
        </div>
      </div>
    </header>
  )
}