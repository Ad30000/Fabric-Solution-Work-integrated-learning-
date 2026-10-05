// src/pages/Terms.jsx
import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'
import { ADDRESS_ONE_LINE, BUSINESS } from '../lib/siteConfig'

const contact = (
  <>
    <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> or{' '}
    <a href={BUSINESS.phoneHref}>{BUSINESS.phoneDisplay}</a>
  </>
)

const sections = [
  {
    id: 'about-us',
    heading: 'About us',
    body: (
      <>
        <p>
          This website is operated by {BUSINESS.name}, a supplier of upholstery
          fabrics, genuine leather, staples, fasteners and upholstery tools.
        </p>
        <ul>
          <li>Physical address: {ADDRESS_ONE_LINE}, {BUSINESS.address.country}</li>
          <li>Telephone / WhatsApp: {BUSINESS.phoneDisplay}</li>
          <li>Email: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></li>
        </ul>
        <p>
          These details are provided in line with section 43 of the Electronic
          Communications and Transactions Act 25 of 2002 (ECTA).
        </p>
      </>
    ),
  },
  {
    id: 'acceptance',
    heading: 'Acceptance of these terms',
    body: (
      <p>
        By using this website, requesting a quote or placing an order, you agree
        to these Terms and Conditions and to our{' '}
        <Link to="/privacy">Privacy Policy</Link>. If you do not agree, please do
        not use the website. Nothing in these terms limits any right you have
        under the Consumer Protection Act 68 of 2008 (CPA) or ECTA.
      </p>
    ),
  },
  {
    id: 'products-and-pricing',
    heading: 'Products and pricing',
    body: (
      <>
        <p>
          All prices are shown in South African Rand (ZAR). Product images are
          for illustration; colours and textures of fabrics and leather may vary
          slightly from what you see on screen.
        </p>
        <p>
          Products are subject to availability. If an item becomes unavailable
          after you have paid, we will contact you and offer a suitable
          alternative or a full refund.
        </p>
        <p>
          If a product is listed at an obviously incorrect price because of an
          error, we will tell you before processing the order and you may cancel
          it for a full refund.
        </p>
      </>
    ),
  },
  {
    id: 'quotes',
    heading: 'Quote requests',
    body: (
      <>
        <p>
          You can request a quote on the website or via WhatsApp. A quote request
          is not an order. Once we send you a priced quote, it becomes an order
          only after you accept it and we confirm it.
        </p>
        <p>
          Quoted prices are valid for the period stated on the quote. Quotes may
          need to be revised if quantities, specifications or stock availability
          change.
        </p>
      </>
    ),
  },
  {
    id: 'orders-and-payment',
    heading: 'Orders and payment',
    body: (
      <>
        <p>
          Online payments are processed securely by our payment provider, Yoco.
          We do not see or store your full card details. Your order is confirmed
          once payment has been successfully received.
        </p>
        <p>
          You can follow your order on the{' '}
          <Link to="/track-order">Track Order</Link> page using your order number
          and the email address you used at checkout.
        </p>
      </>
    ),
  },
  {
    id: 'delivery-and-collection',
    heading: 'Delivery and collection',
    body: (
      <>
        <p>
          Orders can be delivered to the address you provide at checkout or
          collected from our premises at {ADDRESS_ONE_LINE}. Delivery costs and
          estimated delivery times are confirmed when your order is dispatched.
        </p>
        <p>
          Please check your goods on delivery or collection and let us know of
          any damage or missing items as soon as possible.
        </p>
      </>
    ),
  },
  {
    id: 'cancellations-and-returns',
    heading: 'Cancellations, returns and refunds',
    body: (
      <>
        <p>
          <strong>Change of mind (online orders):</strong> under section 44 of
          ECTA you may cancel an online purchase without reason within seven (7)
          days of receiving the goods. You are responsible for the direct cost of
          returning the goods, which must be unused and in their original
          condition. We will refund you within 30 days of receiving your
          cancellation.
        </p>
        <p>
          This cooling-off right does not apply to goods made to your
          specifications, such as fabric or leather cut to a length or size you
          requested, or other clearly personalised items (ECTA section 42).
        </p>
        <p>
          <strong>Defective goods:</strong> under section 56 of the CPA, if goods
          are defective or not of good quality you may return them within six (6)
          months of delivery, at our risk and expense, and choose a repair,
          replacement or refund. This does not apply to damage caused by misuse,
          incorrect installation or normal wear and tear.
        </p>
        <p>To start a cancellation or return, contact us at {contact} with your order number.</p>
      </>
    ),
  },
  {
    id: 'website-use',
    heading: 'Use of the website',
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>use the website for any unlawful or fraudulent purpose;</li>
          <li>try to access the admin area or other accounts without permission;</li>
          <li>interfere with the website&apos;s security or operation.</li>
        </ul>
        <p>
          All content on this website, including text, images and logos, belongs
          to {BUSINESS.name} or its licensors and may not be copied without
          permission.
        </p>
      </>
    ),
  },
  {
    id: 'liability',
    heading: 'Limitation of liability',
    body: (
      <p>
        We take care to keep the information on this website accurate and the
        website available, but we cannot guarantee it will always be error-free
        or uninterrupted. To the extent permitted by law, including the CPA, we
        are not liable for indirect or consequential loss arising from the use of
        this website. Nothing in these terms excludes liability that cannot be
        excluded by law.
      </p>
    ),
  },
  {
    id: 'privacy',
    heading: 'Privacy',
    body: (
      <p>
        We handle your personal information in line with the Protection of
        Personal Information Act 4 of 2013 (POPIA). See our{' '}
        <Link to="/privacy">Privacy Policy</Link> for details.
      </p>
    ),
  },
  {
    id: 'law-and-changes',
    heading: 'Governing law and changes',
    body: (
      <>
        <p>These terms are governed by the laws of the Republic of South Africa.</p>
        <p>
          We may update these terms from time to time. The version on this page,
          with the date shown above, applies to orders placed from that date.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    heading: 'Contact us',
    body: (
      <p>
        Questions about these terms? Contact us at {contact}, or visit us at{' '}
        {ADDRESS_ONE_LINE}.
      </p>
    ),
  },
]

export default function Terms() {
  return (
    <LegalPage
      title="Terms and Conditions"
      intro={`These terms apply to your use of the ${BUSINESS.name} website and to all quotes and orders placed through it.`}
      sections={sections}
    />
  )
}

// References (Sprint 4 updates)
//
// Title: Electronic Communications and Transactions Act 25 of 2002
// Author: Republic of South Africa
// Date: 2002
// Version: Act 25 of 2002
// Availability: https://www.gov.za/documents/electronic-communications-and-transactions-act
//
// Title: Consumer Protection Act 68 of 2008
// Author: Republic of South Africa
// Date: 2008
// Version: Act 68 of 2008
// Availability: https://www.gov.za/documents/consumer-protection-act
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
