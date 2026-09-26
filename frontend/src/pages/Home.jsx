export default function Home() {
  return (
    <section className="mx-auto grid min-h-[72vh] max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <span className="inline-flex rounded-full bg-brand-rust/10 px-3 py-1 text-sm font-semibold text-brand-rust">
          Sprint 3 build
        </span>
        <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Quotes, order tracking and stock control are now connected end-to-end.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-brand-navy/70">
          Browse the demo products, request a quote, track an order, or open the admin workspace to price quotes and adjust inventory.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#/catalogue" className="btn-primary">Browse catalogue</a>
          <a href="#/track" className="btn-secondary">Track an order</a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {[
          ['Quote workflow', 'Product selection → request → admin price → send → convert to order'],
          ['Order tracking', 'Five-stage customer timeline with status history'],
          ['Inventory', 'Admin-only stock adjustment with an audit trail'],
          ['Payments', 'Yoco/order reconciliation with mismatch flags'],
        ].map(([title, text]) => (
          <article key={title} className="card">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-brand-navy/65">{text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
