# Sprint 4 Implementation Summary

## Implemented in this branch

### Frontend
- Added a keyboard-accessible skip link.
- Added accessible labels to desktop/mobile navigation.
- Added lazy loading and async decoding to product images to reduce initial page work.
- Added a 10-second API timeout and credential-aware fetch wrapper for future authenticated admin calls.
- Added Vercel SPA rewrite configuration.

### Backend
- Added Helmet hardening and disabled Express `X-Powered-By`.
- Restricted CORS to configured origins.
- Limited JSON and URL-encoded request bodies to 100 KB.
- Added server-side product ID/query/payload validation.
- Restricted uploads to one JPEG/PNG/WebP image with a 5 MB limit.
- Improved authentication validation and made admin lookup email-specific.
- Required `JWT_SECRET` before issuing tokens.
- Kept JWTs in httpOnly/sameSite cookies.
- Prevented production stack traces from being returned.
- Made production startup fail when the database cannot be reached.
- Added security regression tests.

### DevOps / QA
- Extended GitHub Actions with dependency security audit gates.
- Added Render production service configuration.
- Added k6 load-test scenario targeting 500 concurrent catalogue users.
- Added cross-browser/responsive/accessibility/UAT/release checklists.
- Added Sprint 4 release evidence documentation.

## Verification status

The source files pass Node syntax checks for the modified CommonJS backend files.

Full `npm test`, frontend build/lint, Lighthouse, k6 and deployment verification still need to be run in an environment with the project's npm dependencies installed and the required database/production services available. The supplied presentation's numerical Sprint 4 figures remain targets/predictions until those measurements are actually performed.
