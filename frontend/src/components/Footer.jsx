import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-[#111827] text-white">
      <div className="mx-auto max-w-[1780px] px-6 pb-10 pt-12 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Company */}
          <div>
            <h3 className="text-[20px] font-semibold">
              KZN Fasteners &amp; Fabrics
            </h3>

            <p className="mt-5 max-w-[340px] text-[16px] leading-6 text-gray-400">
              Your trusted supplier of quality upholstery
              materials, fabrics, and tools.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-[20px] font-semibold">
              Quick Links
            </h3>

            <div className="mt-5 flex flex-col gap-3">
              <Link
                to="/products"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Products
              </Link>

              <Link
                to="/quote"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Request Quote
              </Link>

              <Link
                to="/track-order"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Track Order
              </Link>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-[20px] font-semibold">
              Categories
            </h3>

            <div className="mt-5 flex flex-col gap-3">
              <Link
                to="/products?category=fabrics"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Fabrics
              </Link>

              <Link
                to="/products?category=leather"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Leather
              </Link>

              <Link
                to="/products?category=staples"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Staples
              </Link>

              <Link
                to="/products?category=tools"
                className="text-[16px] text-gray-400 transition-colors hover:text-white"
              >
                Tools
              </Link>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-[20px] font-semibold">
              Contact Us
            </h3>

            <div className="mt-5 flex flex-col gap-3">
              <p className="text-[16px] text-gray-400">
                Phone: +27 12 345 6789
              </p>

              <p className="text-[16px] text-gray-400">
                Email: info@kznfasteners.co.za
              </p>

              <a
                href="https://wa.me/27123456789"
                target="_blank"
                rel="noreferrer"
                className="text-[16px] font-medium text-green-500 transition-colors hover:text-green-400"
              >
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-gray-700/60" />

        <div className="pt-9 text-center">
          <p className="text-[16px] text-gray-400">
            © 2026 KZN Fasteners &amp; Fabrics. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
