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

## Integration fixes (applied after the first Sprint 4 push)

The first Sprint 4 push was built on an older copy of the code and silently
reverted Sprints 2-3: admin/order/quote/webhook routes were un-mounted, the
frontend only routed Home/Products/Product Detail, the Sprint 3 model fields,
frontend tests, Vite proxy and `.env` ignore rules were removed. These were
restored while keeping every Sprint 4 change above, plus:

- Admin login page now sends email + password (the Sprint 4 API contract);
  `/api/admin/logout` and `/api/admin/me` restored for the admin UI.
- Yoco webhook raw-body parser restored (HMAC verification needs it).
- CORS: unknown origins get no CORS headers instead of a 500 error;
  `FRONTEND_ORIGIN` still accepted as a fallback for `CORS_ORIGINS`.
- Upload rejections return 400 instead of 500.
- Header account icon points back to `/admin/login` (no `/profile` page exists).
- The Sprint 4 workflow in a top-level `workflows/` folder was never run by
  GitHub; its steps were merged into `.github/workflows/ci.yml`. The audit
  gate uses `--omit=dev`: the only high finding is `braces` inside `nodemon`
  (dev-only, no fixed release), which would otherwise fail every build.
- `backend/src/__tests__/releaseRegression.test.cjs` fails CI if any sprint's
  routes are un-mounted again.

## Verification status

Verified in CI-equivalent runs (Node 20/22, clean `npm ci`):

- Backend: lint 0 errors, 38/38 Jest tests passing (incl. 5 Sprint 4
  security tests and 12 release-regression tests), production audit clean.
- Frontend: lint 0 errors, 20/20 Vitest tests passing, build succeeds,
  production audit clean.
- MySQL 8: migrations + seed, end-to-end smoke test (`npm run test:features`).

Still to be measured against the deployed environment: Lighthouse scores,
k6 load test, cross-browser QA. The presentation's numerical Sprint 4 figures
remain targets until those measurements are recorded.
