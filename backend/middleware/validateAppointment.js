const { isObjectIdOrHexString } = require('mongoose');
const { timeSlots, visitTypes } = require('../config/appointments');

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const bookingDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(date)
    : new Date(NaN);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' })
    .format(new Date());

  let message;
  if (!isObjectIdOrHexString(doctorId)) {
    message = 'Select a valid doctor.';
  } else if (Number.isNaN(bookingDate.getTime()) || bookingDate.toISOString().slice(0, 10) !== date || date < today) {
    message = 'Choose a valid date that is today or later.';
  } else if (!timeSlots.includes(timeSlot)) {
    message = 'Choose an allowed time slot.';
  } else if (!visitTypes.includes(visitType)) {
    message = 'Choose in-person or video.';
  }

  if (message) return res.status(400).json({ success: false, message });
  req.appointment = { doctorId, date: bookingDate, timeSlot, visitType };
  next();
};
