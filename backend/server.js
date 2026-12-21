require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');
const seedDatabase = require('./seed');

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not set');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  await seedDatabase();

  app.listen(PORT, function () {
    console.log('VaultPay backend running on port ' + PORT);
  });
}

startServer().catch(function (error) {
  console.error('Failed to start VaultPay backend:', error.message);
  process.exit(1);
});
