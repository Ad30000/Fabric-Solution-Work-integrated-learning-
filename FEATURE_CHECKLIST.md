# Quotes, order tracking, inventory and payment feature checklist

## Customer-facing

- Quote request form uses the selected/cart products, customer name, email, phone and optional message.
- Website quote submissions are persisted through the backend API.
- WhatsApp quote requests are also logged before opening a pre-filled `wa.me` message.
- Product detail `Request a Quote` carries the selected product and quantity into the quote flow.
- Order tracking searches by order ID.
- Tracking uses five customer-facing stages:
  1. Pending
  2. Paid
  3. Shipped
  4. Out for Delivery / Ready
  5. Delivered / Collected
- Backend tracking returns the current stage and status history.

## Admin quote management

- Incoming quotes are returned newest first.
- Admin can assign/update the quote price.
- Admin can send the priced quote using email or WhatsApp.
- Sending marks the quote as sent.
- Admin can convert a priced quote into a live order without re-entering customer details.
- Converted orders are visible on the order management page.

## Inventory

- Dedicated inventory screen lists all products.
- Zero-stock products are visually flagged.
- Admin can manually correct stock.
- Every correction requires a reason.
- Every correction writes an audit record with previous quantity, new quantity, change amount, admin ID and timestamp.
- After an adjustment, the shared product state refreshes so the storefront sees the new stock value.

## Payments

- Payment reconciliation endpoint compares stored Yoco transactions with order records.
- Missing orders, amount mismatches, reference mismatches and inconsistent paid/order statuses are flagged.
- Admin payment screen displays matched records and records needing review.
- Seed data includes an intentional mismatch for demonstration/testing.
