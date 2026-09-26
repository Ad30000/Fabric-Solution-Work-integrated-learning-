import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Catalogue from './pages/Catalogue'
import QuoteRequest from './pages/QuoteRequest'
import OrderTracking from './pages/OrderTracking'
import AdminSprint3 from './pages/AdminSprint3'
import useHashRoute from './hooks/useHashRoute'

function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-20 text-center">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <a className="btn-primary mt-6 inline-flex" href="#/">Back home</a>
    </section>
  )
}

function App() {
  const { path } = useHashRoute()

  let page = <NotFound />
  if (path === '/') page = <Home />
  if (path === '/catalogue') page = <Catalogue />
  if (path === '/quote') page = <QuoteRequest />
  if (path === '/track') page = <OrderTracking />
  if (path === '/admin') page = <AdminSprint3 />

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  )
}

export default App
