import { useEffect, useState } from 'react'

function readHash() {
  const raw = window.location.hash.slice(1) || '/'
  const [path, queryString = ''] = raw.split('?')
  return { path: path || '/', params: new URLSearchParams(queryString) }
}

export default function useHashRoute() {
  const [route, setRoute] = useState(readHash)

  useEffect(() => {
    const onHashChange = () => setRoute(readHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return route
}
