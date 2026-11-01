# POPIA compliance

How the website meets the Protection of Personal Information Act 4 of 2013 (POPIA). Updated November 2026 after lecturer feedback.

| POPIA requirement | What the site does | Where |
| --- | --- | --- |
| **Accountability** (s8) and **openness** (s17–18) | Privacy Policy names the responsible party and Information Officer, lists what is collected, why, who it is shared with, cross-border storage, retention and rights. Terms of Service cover ECTA and CPA. Both are linked in the footer and the sitemap. | `/privacy`, `/terms` |
| **Consent** (s11) | Checkout and quote forms need a ticked consent box. The API also refuses an order or quote without `popia_consent: true`, and stores `consent_at` and `privacy_policy_version` with it as proof. | `ConsentCheckbox.jsx`, `privacyService.requireConsent()` |
| **Minimality** (s10) | Only name, contact details and delivery address are collected. Card details stay on Yoco's hosted payment page. | Checkout, Yoco |
| **Retention** (s14) | Unconverted quotes: personal details removed after 24 months. Orders: removed after 5 years (tax records). Totals stay for financial records. Run monthly with `npm run privacy:retention`. | `backend/scripts/privacy-retention.cjs` |
| **Security safeguards** (s19) | HTTPS, TLS database connection, hashed passwords, httpOnly session cookie, login lockout, rate limits on tracking and privacy forms, signed payment webhooks. | `backend/src/middleware`, `services/payments` |
| **Access to information** (s23) | Customers ask for a copy on the privacy request form. Admin downloads everything held for that email as JSON. | `/privacy/request`, Admin → Privacy requests → Download data |
| **Correction and deletion** (s24) | Admin can erase personal details from quotes, and from orders past the tax period, in one click. The request is closed with a note of what was removed and what the law requires keeping. | Admin → Privacy requests → Erase personal data |
| **Objection** (s11(3)) | "Stop using my personal information" request type, handled like deletion. | `/privacy/request` |
| **Cookies / analytics** | Google Analytics only loads after the visitor accepts the cookie banner, and can be withdrawn from "Cookie Settings" in the footer. | `CookieConsent.jsx`, `lib/analytics.js` |
| **Record of requests** | Every privacy request is stored with status, admin note, who resolved it and when, as proof it was answered within 30 days. | `PrivacyRequests` table |

## Database changes (migration `20261101090000-popia-consent-and-privacy-requests`)

- `Orders` and `QuoteRequests`: new `consent_at`, `privacy_policy_version` and `anonymised_at` columns.
- New `PrivacyRequests` table.

## Still to do by the business (not code)

- Register the Information Officer with the Information Regulator (eServices portal).
- Keep the Privacy Policy version in `privacyService.cjs` (`PRIVACY_POLICY_VERSION`) in step with the "Last updated" date on the policy.
- Schedule `npm run privacy:retention` monthly (for example as a Render Cron Job).

## References

- Republic of South Africa (2013) *Protection of Personal Information Act 4 of 2013*. Available at: https://www.gov.za/documents/protection-personal-information-act
- Information Regulator (South Africa) (n.d.) Available at: https://inforegulator.org.za/
