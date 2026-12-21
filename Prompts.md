# Prompts Used

### Prompt 1

**Task:** Plan the project structure for a role-based invoicing portal.

**Prompt:** "I am building a secure invoicing portal for a B2B consultancy. Admins create invoices, clients see only their own invoices and pay through Stripe. I want a React frontend and an Express/MongoDB backend in separate folders. Suggest a clean structure and the models I need."

**AI Response Summary:** Suggested a `frontend/` and `backend/` layout, with backend folders for models, routes, middleware and utilities. The main models were User, with an admin/client role, and Invoice, linked to a client with line items, totals, status and payment fields.

**What I Changed:** Kept `server.js` as the backend start entry and put the Express wiring in `app.js`. I also added a separate `seed.js` so demo accounts and business records are created only when the database is empty.

### Prompt 2

**Task:** JWT login and role-based access control.

**Prompt:** "Write an Express login route using bcrypt and JWT. I need middleware that verifies the token on protected routes, plus separate checks so only admins can list clients and only clients can start a payment."

**AI Response Summary:** Provided a login handler that compares the bcrypt hash and signs a seven-day JWT, token middleware that reads the Bearer header, and role middleware returning 403 JSON errors.

**What I Changed:** The middleware loads the user from MongoDB after verifying the token instead of trusting the role inside the token alone. Login returns the same "Invalid email or password" message for an unknown email and a wrong password, and password hashes are excluded from user queries by default.

### Prompt 3

**Task:** Prevent IDOR access to another client's invoice.

**Prompt:** "A client could change the invoice id in the URL and request another client's invoice from GET /api/invoices/:id. How do I stop this on the backend for invoice details, checkout and PDF download?"

**AI Response Summary:** Explained that hiding invoices in the frontend is not security. Every invoice route should load the invoice, compare its client id with the signed-in user's id, allow admins, and return 403 when a client asks for someone else's invoice.

**What I Changed:** Put the ownership check in one shared `findAccessibleInvoice` helper and reused it for the detail, checkout and receipt routes. A missing or invalid invoice id returns 404, while another client's real invoice returns 403 with the message "Forbidden: you do not have access to this invoice". The invoice list route also forces `client = req.user.id` for client users.

### Prompt 4

**Task:** Calculate invoice totals safely on the server.

**Prompt:** "The admin form sends line items with description, quantity and rate. How should the backend validate the items and calculate subtotal, 10% tax and total without trusting totals from the browser?"

**AI Response Summary:** Suggested validating that items are a non-empty array, descriptions are present, quantities are positive whole numbers and rates are not negative. Totals should be calculated in a shared server helper and rounded to two decimal places.

**What I Changed:** Added `calculateTotals` beside the Invoice model and reused it for both seeded invoices and admin-created invoices. The frontend shows a live preview, but the stored values always come from the backend calculation. Invoice numbers are generated sequentially in the `INV-1001` format.

### Prompt 5

**Task:** Create a Stripe Checkout Session for one invoice.

**Prompt:** "How do I create a Stripe Checkout Session from an invoice with multiple line items plus a tax line, store the session id, and send the client back to success and cancelled pages?"

**AI Response Summary:** Suggested converting each item rate to cents for `price_data.unit_amount`, adding tax as its own line item, putting the invoice id in session metadata, and building success/cancel URLs from the configured frontend URL.

**What I Changed:** Checkout is restricted to the owning client; admins receive 403. An already Paid invoice returns 400 before Stripe is called. If `STRIPE_SECRET_KEY` is missing, the API returns a clear 503 instead of crashing, which makes local setup problems easy to identify.

### Prompt 6

**Task:** Verify Stripe webhooks and use them as the payment source of truth.

**Prompt:** "Stripe sends checkout.session.completed to POST /api/webhooks/stripe. How do I verify the signature with stripe.webhooks.constructEvent, and why does Express need the raw body for this route instead of parsed JSON?"

**AI Response Summary:** Explained that Stripe signs the exact bytes of the request body. If Express parses and re-serializes the JSON first, spacing or key order can change and signature verification fails. The webhook route must use `express.raw({ type: 'application/json' })`, pass the raw buffer, the `stripe-signature` header and the webhook secret to `constructEvent`, and return 400 when verification throws.

**What I Changed:** Registered the webhook route in `app.js` before `express.json()` so only that route receives the raw body. The invoice is marked Paid only inside the verified webhook handler; the frontend success page merely polls invoice status. I added clear server logs for webhook received, signature verified, invoice marked paid, PDF generated and email sent. Duplicate webhook deliveries for an already Paid invoice return 200 without sending another receipt.

### Prompt 7

**Task:** Generate a professional PDF receipt as a buffer.

**Prompt:** "Using PDFKit, how do I generate an invoice receipt with company branding, billed-to details, an items table, subtotal, tax, total and a PAID stamp, and collect it into a Buffer so I can email it and also send it as a download?"

**AI Response Summary:** PDFKit documents are streams. The suggested approach was to listen for `data` chunks, push them into an array, and resolve a Promise with `Buffer.concat(chunks)` on the `end` event. Fixed x/y coordinates were suggested for the header, details, table columns and totals.

**What I Changed:** Built one `generateInvoicePdf` helper used by both the download route and the receipt email, so both documents always match. Paid invoices are titled "PAYMENT RECEIPT" with a green PAID stamp and paid date; unpaid invoices are titled "INVOICE" with their current status. No temporary PDF file is written to disk.

### Prompt 8

**Task:** Email the PDF receipt after payment confirmation.

**Prompt:** "After the Stripe webhook marks an invoice Paid, how do I email the PDF receipt to the client with Nodemailer, using real SMTP settings when available and a test account for demos?"

**AI Response Summary:** Suggested creating a Nodemailer transporter from SMTP environment variables, attaching the PDF buffer with a filename and `application/pdf` content type, and using `nodemailer.createTestAccount()` with Ethereal when SMTP settings are absent. `getTestMessageUrl` provides a preview link for test mail.

**What I Changed:** The transporter is cached so a new Ethereal account is not created for every receipt. Email errors are caught and logged inside the webhook handler, because a mail problem must not undo a confirmed payment or make Stripe keep retrying a handled event. `receiptEmailedAt` is saved only after the email is accepted.

### Prompt 9

**Task:** Frontend route guards and payment confirmation page.

**Prompt:** "In React Router, how do I send admins to /admin and clients to /dashboard after login, show a 403 page when a client manually opens /admin, and make the Stripe success page wait for backend confirmation?"

**AI Response Summary:** Suggested an auth context backed by localStorage, a protected-route component that checks both login state and role, and a success page that polls the invoice endpoint every two seconds until the status becomes Paid or a retry limit is reached.

**What I Changed:** The guard renders the dedicated 403 Unauthorized page for the wrong role instead of silently redirecting, matching the brief. Pay buttons disable themselves and show "Processing..." while a checkout session is being created, preventing double-click double-charge attempts. The success page never changes invoice status itself.

### Prompt 10

**Task:** Seed realistic demo data.

**Prompt:** "Write a seed function that creates an admin, two client companies and sample consulting invoices in Pending, Paid and Overdue states, only when the users collection is empty."

**AI Response Summary:** Suggested checking the user count first, hashing seeded passwords with bcrypt, and creating invoices with realistic consulting line items and due dates relative to the current date.

**What I Changed:** Used named Nexus, Acme and Globex accounts with six consulting invoices across both clients. Paid invoices include a paid date, overdue invoices have past due dates, and every seeded total uses the same server calculation as newly created invoices.

## Receipt email on hosts that block SMTP

**Prompt:** "The deployed backend marks invoices Paid and generates the PDF, but receipt email times out because the host blocks outbound SMTP ports. How do I keep Nodemailer for local/SMTP setups and still deliver email in production?"

**AI Response Summary:** Suggested sending through an HTTPS email API (Brevo) when an API key and a verified sender address are configured, keeping the same subject, body and PDF attachment (base64-encoded for the API), and falling back to the existing Nodemailer transporter otherwise.

**What I Changed:** The Brevo path runs only when `BREVO_API_KEY` and `EMAIL_FROM` are set, logs the returned message id, and throws on a non-2xx response so the webhook handler's existing catch keeps payment confirmation independent of email delivery. `receiptEmailedAt` is still saved only after the provider accepts the message.
