const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const invoiceRoutes = require('./routes/invoices');
const webhookRoutes = require('./routes/webhooks');

const app = express();

function isAllowedOrigin(origin) {
  if (!origin) {
    return true;
  }

  const frontendUrl = process.env.FRONTEND_URL;
  if (frontendUrl) {
    return origin === frontendUrl.replace(/\/$/, '');
  }

  // Local development only when no production frontend URL is configured.
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

app.use(
  cors({
    origin: function (origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin not allowed by CORS'));
      }
    },
  })
);

app.get('/', function (req, res) {
  return res.json({
    message: 'VaultPay Financial Core API is running',
    service: 'Nexus Corporate Services',
  });
});

// The Stripe webhook must be registered before express.json() and must
// receive the raw body for signature verification.
app.use(
  '/api/webhooks',
  express.raw({ type: 'application/json' }),
  webhookRoutes
);

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api', adminRoutes);
app.use('/api/invoices', invoiceRoutes);

app.use(function (req, res) {
  return res.status(404).json({ message: 'Route not found' });
});

// Structured JSON errors only - stack traces stay in the server logs.
app.use(function (error, req, res, next) {
  console.error(error);
  if (error.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ message: 'Origin not allowed' });
  }
  return res
    .status(error.status || 500)
    .json({ message: 'Something went wrong on the server' });
});

module.exports = app;
