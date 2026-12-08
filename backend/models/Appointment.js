const { Schema, model } = require('mongoose');
const { timeSlots, visitTypes, statuses, activeStatuses } = require('../config/appointments');

const appointmentSchema = new Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, enum: timeSlots, required: true },
  visitType: { type: String, enum: visitTypes, default: 'in-person' },
  fee: { type: Number, min: 0, required: true },
  status: { type: String, enum: statuses, default: 'booked' }
}, { timestamps: true, collection: 'Appointment' });

// MongoDB enforces uniqueness for active bookings, even across API instances.
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { status: { $in: activeStatuses } } }
);
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = model('Appointment', appointmentSchema);
