const { Schema, model } = require('mongoose');

const doctorSchema = new Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  consultationFee: { type: Number, required: true, min: 100, max: 5000 },
  userId: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true, select: false },
  isAvailable: { type: Boolean, default: true }
}, { timestamps: true, collection: 'Doctor' });

module.exports = model('Doctor', doctorSchema);
