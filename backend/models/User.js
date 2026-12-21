const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Password hashes are never returned unless a route asks for them.
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'client'], required: true },
    company: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    company: user.company || '',
  };
}

const User = mongoose.model('User', userSchema);

module.exports = { User, formatUser };
