# VaultPay Financial Core

VaultPay Financial Core is a secure invoicing portal built for Nexus Corporate Services. Admins manage clients and invoices from one dashboard, while each client can sign in to view only their own invoices, pay securely through Stripe Checkout, and download a PDF invoice or payment receipt.

When Stripe confirms a payment through a signed webhook, the backend marks the invoice as Paid, generates a professional PDF receipt with PDFKit, and emails the receipt to the client with Nodemailer.

## Features

- Role-based access for Admin and Client users
- JWT authentication with bcrypt password hashing
- Admin dashboard with revenue, outstanding balance, invoice counts and client totals
- Invoice creation with dynamic line items, 10% tax and server-side total calculation
- Client dashboard showing only that client's invoices
- IDOR protection: a client requesting another client's invoice receives `403 Forbidden`
- Stripe Checkout for card payments
- Double-click protection on Pay Invoice buttons
- Stripe webhook signature verification with `stripe.webhooks.constructEvent`
- Payment status confirmed only by the webhook, never by the frontend success page
- Idempotent webhook handling for duplicate Stripe events
- Professional PDF invoice/receipt generation
- Automatic receipt email with the PDF attached
- Receipt email via Brevo HTTPS API or Nodemailer SMTP, with an Ethereal test-mail fallback for demos
- Responsive navy finance-portal interface

## Tech Stack

**Frontend**

- React
- Vite
- Tailwind CSS
- React Router
- Sonner

**Backend**

- Node.js
- Express
- MongoDB with Mongoose
- JSON Web Tokens
- bcryptjs
- Stripe
- PDFKit
- Nodemailer

## Demo Accounts

The database is seeded automatically on first start when the users collection is empty.

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Admin | Evelyn Croft | `admin@nexuscorporate.com` | `admin123` |
| Client | Sarah Mitchell, Acme Corporation | `client@acme.com` | `client123` |
| Client | David Chen, Globex Inc | `client@globex.com` | `client123` |

The seeded data includes Pending, Paid and Overdue invoices for both clients.

## Local Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Update `backend/.env` with your MongoDB connection and secrets:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/vaultpay
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET=whsec_replace_me
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
BREVO_API_KEY=
EMAIL_FROM=
```

If `BREVO_API_KEY` and `EMAIL_FROM` (a verified Brevo sender) are set, receipt email is sent through the Brevo HTTPS API, which also works on hosts that block outbound SMTP ports. Otherwise Nodemailer is used: real SMTP when the SMTP values are set, or an Ethereal test account with a preview URL in the backend logs when they are left empty.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend environment:

```env
VITE_API_URL=http://localhost:5000
```

The frontend runs on `http://localhost:5173` by default.

## Stripe Test Payment

1. Sign in as Admin and create an invoice for a client.
2. Sign out and sign in as that client.
3. Open the invoice and click **Pay Invoice**.
4. On Stripe Checkout, use the test card:

```text
4242 4242 4242 4242
```

Use any future expiry date and any three-digit CVC.

The browser returns to the payment success page, which polls the invoice status. The invoice becomes Paid only after the backend receives and verifies Stripe's `checkout.session.completed` webhook.

For local webhook testing, forward Stripe events to:

```text
http://localhost:5000/api/webhooks/stripe
```

Use the webhook signing secret provided for that endpoint as `STRIPE_WEBHOOK_SECRET`.

## API Endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Signed-in user | Return the current user |
| `GET` | `/api/clients` | Admin | List client accounts with invoice totals |
| `GET` | `/api/stats` | Admin | Revenue, outstanding amount and invoice counts |
| `GET` | `/api/invoices` | Admin or Client | Admin sees all invoices; client sees only their own |
| `GET` | `/api/invoices?status=Pending` | Admin or Client | Filter invoices by `Pending`, `Paid` or `Overdue` |
| `POST` | `/api/invoices` | Admin | Create an invoice |
| `GET` | `/api/invoices/:id` | Admin or owning client | View one invoice |
| `POST` | `/api/invoices/:id/checkout` | Owning client | Create a Stripe Checkout Session |
| `GET` | `/api/invoices/:id/receipt` | Admin or owning client | Download the invoice/receipt PDF |
| `POST` | `/api/webhooks/stripe` | Stripe | Verify payment events and send receipts |

## Security Notes

- Every protected API route verifies the JWT on the server.
- Admin-only routes check the user's role again in backend middleware.
- Invoice ownership is checked before invoice details, checkout or PDF download are allowed.
- A client requesting another client's invoice receives `403` with a clear JSON message.
- Passwords are stored as bcrypt hashes and password hashes are not returned by the API.
- Invoice subtotal, tax and total are calculated by the backend instead of trusting browser values.
- Stripe Checkout success in the browser does not mark an invoice as Paid.
- The webhook route receives Stripe's raw request body and verifies its signature with `stripe.webhooks.constructEvent`.
- Duplicate webhook deliveries are ignored after an invoice is already Paid, preventing duplicate receipt emails.
- CORS is restricted to the configured `FRONTEND_URL` in production.
- Stripe keys, webhook secrets and SMTP passwords belong in environment variables, never in source code.

## Deployment

### Frontend on Vercel

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://your-backend-domain`

### Backend on Railway

- Root directory: `backend`
- Start command: `node server.js`
- Environment variables:
  - `MONGODB_URI`
  - `JWT_SECRET`
  - `FRONTEND_URL=https://your-frontend-domain`
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `SMTP_HOST`
  - `SMTP_PORT`
  - `SMTP_USER`
  - `SMTP_PASS`
  - `BREVO_API_KEY`
  - `EMAIL_FROM`

After deploying the backend, create a Stripe webhook endpoint pointing to:

```text
https://your-backend-domain/api/webhooks/stripe
```

Subscribe it to `checkout.session.completed`, then save its signing secret as `STRIPE_WEBHOOK_SECRET` on the backend.

## Project Structure

```text
vaultpay-financial-core/
  frontend/
    src/
      components/
      context/
      lib/
      pages/
  backend/
    middleware/
    models/
    routes/
    utils/
    app.js
    seed.js
    server.js
  Prompts.md
  README.md
```
