// src/pages/Privacy.jsx
import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'
import { ADDRESS_ONE_LINE, BUSINESS } from '../lib/siteConfig'
import { analyticsConfigured, resetConsent } from '../lib/analytics'

const email = <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>

const sections = [
  {
    id: 'who-we-are',
    heading: 'Who we are',
    body: (
      <>
        <p>
          {BUSINESS.name} (&quot;we&quot;, &quot;us&quot;) is the responsible
          party for the personal information collected through this website, as
          defined in the Protection of Personal Information Act 4 of 2013
          (POPIA).
        </p>
        <ul>
          <li>Address: {ADDRESS_ONE_LINE}, {BUSINESS.address.country}</li>
          <li>Email: {email}</li>
          <li>Telephone: {BUSINESS.phoneDisplay}</li>
        </ul>
        <p>
          Privacy questions and requests can be sent to our Information Officer
          at {email}.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    heading: 'Information we collect',
    body: (
      <>
        <p>We only collect what we need to serve you:</p>
        <ul>
          <li>
            <strong>Orders:</strong> your name, email address, phone number,
            delivery address, the products you buy and the order total.
          </li>
          <li>
            <strong>Quote requests:</strong> your name, email address, phone
            number, optional message and the products you are interested in.
          </li>
          <li>
            <strong>Payments:</strong> card payments are handled by Yoco. We
            receive a payment reference, amount and status, but never your full
            card details.
          </li>
          <li>
            <strong>Technical information:</strong> our servers record basic
            request logs, such as IP address, browser type and the pages
            requested, for security and troubleshooting.
          </li>
          <li>
            <strong>Analytics (only with your consent):</strong> how you use the
            website, such as pages visited, approximate location and device type,
            through Google Analytics.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use-it',
    heading: 'How we use your information',
    body: (
      <ul>
        <li>to process, deliver and support your orders, and to let you track them;</li>
        <li>to prepare and send the quotes you request, by email or WhatsApp;</li>
        <li>to answer your questions and handle returns or complaints;</li>
        <li>to keep the website secure and prevent fraud;</li>
        <li>to meet legal and tax record-keeping obligations;</li>
        <li>with your consent, to understand and improve how the website is used.</li>
      </ul>
    ),
  },
  {
    id: 'lawful-basis',
    heading: 'Why we are allowed to process it',
    body: (
      <p>
        Under section 11 of POPIA we process your information because it is
        needed to conclude or perform our contract with you (orders and quotes),
        to comply with the law, for our legitimate interest in running a secure
        website, or because you gave consent (analytics). We do not send you
        marketing messages unless you have agreed to receive them.
      </p>
    ),
  },
  {
    id: 'sharing',
    heading: 'Who we share it with',
    body: (
      <>
        <p>
          We do not sell your personal information. We share it only with
          service providers (&quot;operators&quot;) who help us run the business,
          under obligations to keep it secure and confidential:
        </p>
        <ul>
          <li><strong>Yoco</strong>: payment processing;</li>
          <li><strong>Render</strong>: website and application hosting;</li>
          <li><strong>Aiven</strong>: secure database hosting;</li>
          <li><strong>Google</strong>: website analytics, only if you accept analytics cookies;</li>
          <li>
            <strong>WhatsApp (Meta)</strong>: only when you choose to contact us
            or receive a quote via WhatsApp;
          </li>
          <li>couriers, when your order is delivered.</li>
        </ul>
        <p>We may also disclose information where the law requires it.</p>
      </>
    ),
  },
  {
    id: 'cross-border',
    heading: 'Information stored outside South Africa',
    body: (
      <p>
        Some of our service providers (hosting, database and analytics) store
        information on servers outside South Africa. In line with section 72 of
        POPIA, we only use providers that are bound by laws, binding agreements
        or policies that give your information a level of protection comparable
        to POPIA.
      </p>
    ),
  },
  {
    id: 'cookies',
    heading: 'Cookies and similar technologies',
    body: (
      <>
        <ul>
          <li>
            <strong>Essential:</strong> your shopping cart and cookie choice are
            stored in your browser&apos;s local storage, and staff who log in to
            the admin area receive a secure session cookie. These are needed for
            the website to work.
          </li>
          <li>
            <strong>Analytics (optional):</strong> Google Analytics cookies
            (such as <code>_ga</code>) are only set if you click &quot;Accept
            analytics&quot;. Admin pages are never tracked.
          </li>
        </ul>
        {analyticsConfigured() && (
          <p>
            You can change your choice at any time:{' '}
            <button
              type="button"
              onClick={resetConsent}
              className="font-medium text-red-600 underline"
            >
              open cookie settings
            </button>
            .
          </p>
        )}
      </>
    ),
  },
  {
    id: 'retention',
    heading: 'How long we keep it',
    body: (
      <>
        <p>We keep personal information only for as long as we need it:</p>
        <ul>
          <li>
            <strong>Quote requests</strong> that do not become orders: 24 months,
            then your name and contact details are removed automatically.
          </li>
          <li>
            <strong>Orders and payment records</strong>: 5 years, as tax law
            requires, then your name, contact details and delivery address are
            removed. Order totals stay for our financial records.
          </li>
          <li>
            <strong>Privacy requests</strong>: kept as a record that we answered
            them.
          </li>
        </ul>
        <p>
          When you place an order or request a quote we also record the date you
          gave consent and which version of this policy applied.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    heading: 'How we protect it',
    body: (
      <p>
        We use reasonable technical and organisational measures (section 19 of
        POPIA), including encrypted HTTPS connections, an encrypted database
        connection, hashed staff passwords, access limited to authorised staff,
        and protection against repeated login attempts. If we become aware of a
        security compromise affecting your information, we will notify you and
        the Information Regulator as POPIA requires.
      </p>
    ),
  },
  {
    id: 'your-rights',
    heading: 'Your rights',
    body: (
      <>
        <p>Under POPIA you have the right to:</p>
        <ul>
          <li>ask whether we hold your personal information, and request a copy of it;</li>
          <li>ask us to correct or delete information that is inaccurate, outdated or no longer needed;</li>
          <li>object to the processing of your information on reasonable grounds;</li>
          <li>withdraw consent you have given, such as for analytics, at any time;</li>
          <li>lodge a complaint with the Information Regulator.</li>
        </ul>
        <p>
          To make a request, use our{' '}
          <Link to="/privacy/request">privacy request form</Link> or email{' '}
          {email}. We respond within 30 days and may ask you to confirm your
          identity first. Order records we must keep for tax purposes are kept
          until the 5-year period ends, then removed.
        </p>
      </>
    ),
  },
  {
    id: 'regulator',
    heading: 'Information Regulator',
    body: (
      <>
        <p>
          If you are not satisfied with how we handle your information, you can
          contact the Information Regulator (South Africa):
        </p>
        <ul>
          <li>
            Website:{' '}
            <a href="https://inforegulator.org.za" target="_blank" rel="noreferrer">
              inforegulator.org.za
            </a>
          </li>
          <li>
            Email:{' '}
            <a href="mailto:enquiries@inforegulator.org.za">
              enquiries@inforegulator.org.za
            </a>
          </li>
          <li>Toll free: 0800 017 160</li>
        </ul>
      </>
    ),
  },
  {
    id: 'children-and-changes',
    heading: 'Children and changes to this policy',
    body: (
      <>
        <p>
          This website is not intended for children under 18, and we do not
          knowingly collect their personal information.
        </p>
        <p>
          We may update this policy from time to time. The latest version is
          always on this page, with the date shown above. See also our{' '}
          <Link to="/terms">Terms of Service</Link>.
        </p>
      </>
    ),
  },
]

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`This policy explains how ${BUSINESS.name} collects, uses and protects your personal information when you use our website, request a quote or place an order.`}
      sections={sections}
    />
  )
}

// References (Sprint 4 updates)
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
//
// Title: Electronic Communications and Transactions Act 25 of 2002
// Author: Republic of South Africa
// Date: 2002
// Version: Act 25 of 2002
// Availability: https://www.gov.za/documents/electronic-communications-and-transactions-act
//
// Title: Information Regulator (South Africa)
// Author: Information Regulator
// Date: (N/A)
// Version: (N/A)
// Availability: https://inforegulator.org.za/
//
// Title: Manage privacy settings (Turn off Google Analytics)
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4 (gtag.js)
// Availability: https://developers.google.com/tag-platform/security/guides/privacy
