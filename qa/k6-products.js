import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  scenarios: {
    catalogue: {
      executor: 'constant-vus',
      vus: 500,
      duration: '30s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.001'],
    http_req_duration: ['avg<1000'],
  },
}

const BASE_URL = __ENV.API_URL || 'http://localhost:4000'

export default function () {
  const response = http.get(`${BASE_URL}/api/products`)
  check(response, {
    'catalogue returns 200': (r) => r.status === 200,
    'catalogue returns JSON': (r) =>
      r.headers['Content-Type']?.includes('application/json'),
  })
  sleep(1)
}
