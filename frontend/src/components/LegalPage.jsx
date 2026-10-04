// src/components/LegalPage.jsx
// Shared layout for the Terms and Privacy pages
import { LEGAL_LAST_UPDATED } from '../lib/siteConfig'
import usePageTitle from '../lib/usePageTitle'

export default function LegalPage({ title, intro, sections }) {
  usePageTitle(title)

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-4xl font-bold text-gray-900">{title}</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: {LEGAL_LAST_UPDATED}</p>
      {intro && <p className="mt-6 text-gray-700">{intro}</p>}

      <nav aria-label="On this page" className="mt-8 rounded-lg border border-gray-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-gray-900">On this page</p>
        <ol className="grid list-decimal gap-1 pl-5 text-sm text-red-600 sm:grid-cols-2">
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className="hover:underline">
                {section.heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 space-y-10">
        {sections.map((section, index) => (
          <section key={section.id} id={section.id} className="scroll-mt-24">
            <h2 className="mb-3 text-xl font-semibold text-gray-900">
              {index + 1}. {section.heading}
            </h2>
            <div className="space-y-3 leading-7 text-gray-700 [&_a]:text-red-600 [&_a]:underline [&_li]:ml-5 [&_li]:list-disc">
              {section.body}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
