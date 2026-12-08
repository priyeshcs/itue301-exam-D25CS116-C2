const { randomUUID } = require('node:crypto');
const router = require('express').Router();
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const requireDoctorProfile = require('../middleware/requireDoctorProfile');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const { visitProgress } = require('../config/appointments');

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.appointment;
  const doctor = await Doctor.findById(doctorId);
  if (!doctor?.isAvailable) {
    return res.status(400).json({ success: false, message: 'This doctor is unavailable.' });
  }

  const clash = await Appointment.exists({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (clash) {
    return res.status(409).json({ success: false, message: 'This doctor already has an appointment in that slot.' });
  }

  const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;
  const appointment = await Appointment.create({
    doctorId, date, timeSlot, visitType, fee,
    patientId: req.user.id,
    appointmentNo: `MS-${Date.now().toString(36).toUpperCase()}-${randomUUID()}`
  });
  res.status(201).json({ success: true, appointment });
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: date.toISOString().slice(0, 10),
    timeSlot
  });
});

router.get('/my', authGuard, authorize('patient'), async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, timeSlot: -1 })
    .populate('doctorId', 'name specialization');
  res.json({ success: true, appointments });
});

router.get('/doctor', authGuard, authorize('doctor'), requireDoctorProfile, async (req, res) => {
  const appointments = await Appointment.find({ doctorId: req.doctorId })
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name');
  res.json({ success: true, appointments });
});

router.patch('/:id/cancel', authGuard, authorize('patient'), async (req, res) => {
  const existing = await Appointment.findById(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Appointment not found.' });
  if (existing.patientId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own appointment.' });
  }

  const appointment = await Appointment.findOneAndUpdate(
    { _id: existing._id, patientId: req.user.id, status: 'booked' },
    { status: 'cancelled' },
    { returnDocument: 'after', runValidators: true }
  ).populate('doctorId', 'name specialization');
  if (!appointment) {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' });
  }
  res.json({ success: true, appointment });
});

router.patch('/:id/status', authGuard, authorize('doctor'), requireDoctorProfile, async (req, res) => {
  const { status } = req.body || {};
  const targetIndex = visitProgress.indexOf(status);
  if (targetIndex < 1) {
    return res.status(400).json({ success: false, message: 'Choose a valid next status.' });
  }
  const appointment = await Appointment.findOneAndUpdate(
    { _id: req.params.id, doctorId: req.doctorId, status: visitProgress[targetIndex - 1] },
    { status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!appointment) {
    const exists = await Appointment.exists({ _id: req.params.id, doctorId: req.doctorId });
    if (!exists) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    return res.status(400).json({ success: false, message: 'Appointments must move forward one step at a time.' });
  }
  res.json({ success: true, appointment });
});

module.exports = router;
