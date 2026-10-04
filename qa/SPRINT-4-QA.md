# Sprint 4 QA & Release Evidence

## Scope

Sprint 4 covers accessibility, performance, cross-browser QA, UAT fixes, backend validation, load testing, security review and production deployment.

## Automated gates

| Gate | Command/tool | Acceptance target |
|---|---|---|
| Frontend lint | `npm run lint` | 0 errors |
| Frontend build | `npm run build` | Build succeeds |
| Backend lint | `npm run lint` | 0 errors |
| Backend tests | `npm test -- --coverage` | All tests pass |
| Dependency security | `npm audit --audit-level=high` | No high/critical vulnerabilities |
| Load test | `k6 run qa/k6-products.js` | <1s average, <0.1% failures |
| Lighthouse | Chrome DevTools/Lighthouse | Performance ≥80, Accessibility ≥85 |

> Record actual measured results in this file after running each test. Do not replace measured results with predicted figures.

## Accessibility checklist

- [ ] Every meaningful image has useful alt text.
- [ ] Every form control has a visible label or accessible name.
- [ ] All interactive controls work with Tab, Enter and Space.
- [ ] Focus indicators remain visible.
- [ ] Colour contrast is checked against WCAG 2.1 AA.
- [ ] Mobile navigation exposes `aria-expanded` and an accessible label.
- [ ] Page headings follow a logical hierarchy.

## Cross-browser matrix

| Flow | Chrome | Firefox | Safari | Edge | 375px | 768px | 1280px |
|---|---|---|---|---|---|---|---|
| Home loads | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Catalogue/search | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Product detail | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Add to cart | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Navigation | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

## Security review

- [x] Helmet security headers enabled.
- [x] CORS allowlist enabled through `CORS_ORIGINS`.
- [x] JSON/urlencoded request bodies limited to 100 KB.
- [x] Product IDs and product numeric fields validated server-side.
- [x] Uploads limited to one image and 5 MB.
- [x] Upload MIME allowlist restricted to JPEG/PNG/WebP.
- [x] Admin login rate limiting enabled.
- [x] JWT stored in an httpOnly, sameSite cookie.
- [x] JWT secret required before issuing tokens.
- [x] Production errors do not expose stack traces.
- [x] Dependency audit added to CI.
- [ ] Confirm no secrets are committed to Git.
- [ ] Run a production `npm audit` and record the result.

## UAT scenarios

1. Browse the catalogue and filter products.
2. Open a product and verify price/stock/image.
3. Use keyboard-only navigation.
4. Add an in-stock product to the cart.
5. Attempt to add an out-of-stock product.
6. Submit invalid product/admin input and verify a 400 response.
7. Request a product that does not exist and verify 404.
8. Attempt an admin endpoint without authentication and verify 401.
9. Attempt an admin endpoint as a non-admin and verify 403.
10. Submit more than five failed admin logins within 15 minutes and verify 429.

## Release checklist

- [ ] CI green on the release commit.
- [ ] Pull request reviewed and approved.
- [ ] Environment variables configured in production.
- [ ] Backend health endpoint returns 200.
- [ ] Frontend production build succeeds.
- [ ] Database migrations applied.
- [ ] Smoke test completed after deployment.
- [ ] Actual Lighthouse and k6 measurements recorded.
