const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String, required: true, unique: true, lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.']
  },
  password: { type: String, required: true, select: false },
  phone: { type: String, required: true, match: [/^\d{10}$/, 'Phone must contain 10 digits.'] },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  isActive: { type: Boolean, default: true },
  sessionVersion: { type: Number, default: 0 }
}, { timestamps: true, collection: 'User' });

module.exports = model('User', userSchema);
