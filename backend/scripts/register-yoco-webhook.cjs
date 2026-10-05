// Registers this API's webhook URL with Yoco and prints the signing secret.
//
//   npm run yoco:webhook -- https://kzn-fasteners-api.onrender.com/api/webhooks/yoco
//   npm run yoco:webhook -- --list
//   npm run yoco:webhook -- --delete <webhook id>
//
// Needs YOCO_SECRET_KEY in the environment (the same sk_test_/sk_live_ key the
// API uses). Yoco shows the webhook secret ONCE - copy it straight into
// YOCO_WEBHOOK_SECRET on Render. Webhooks belong to the key's mode, so test and
// live keys each need their own registration.
require('dotenv').config()

const API = 'https://payments.yoco.com/api/webhooks'
const key = (process.env.YOCO_SECRET_KEY || '').trim()

async function call(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data = text
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    // keep the raw text
  }
  if (!res.ok) {
    throw new Error(`Yoco replied ${res.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`)
  }
  return data
}

async function main() {
  if (!key) throw new Error('Set YOCO_SECRET_KEY first (sk_test_... or sk_live_...).')
  const [arg, value] = process.argv.slice(2)

  if (!arg || arg === '--list') {
    const data = await call('GET', API)
    const hooks = data.subscriptions || data.webhooks || data
    console.log(JSON.stringify(hooks, null, 2))
    if (!arg) console.log('\nTo register: npm run yoco:webhook -- https://<your-api>/api/webhooks/yoco')
    return
  }

  if (arg === '--delete') {
    if (!value) throw new Error('Usage: npm run yoco:webhook -- --delete <webhook id>')
    await call('DELETE', `${API}/${value}`)
    console.log(`Deleted webhook ${value}`)
    return
  }

  if (!/^https:\/\/.+\/api\/webhooks\/yoco$/.test(arg)) {
    throw new Error('The URL must be https and end in /api/webhooks/yoco')
  }
  const data = await call('POST', API, { name: 'kzn-fasteners', url: arg })
  console.log(`Registered webhook ${data.id || ''} -> ${data.url || arg}`)
  console.log('\nYOCO_WEBHOOK_SECRET (shown once - put it in Render now):\n')
  console.log(data.secret)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})

// References (Sprint 4 updates)
//
// Title: Listen for events
// Author: Yoco
// Date: (N/A)
// Version: Yoco Online Payments API
// Availability: https://developer.yoco.com/guides/online-payments/webhooks/listen-for-events
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
