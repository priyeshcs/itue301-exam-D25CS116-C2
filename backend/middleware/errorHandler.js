function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found.' });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(detail => detail.message);
    return res.status(400).json({ success: false, message: 'Validation failed.', errors });
  }
  if (error.code === 11000) {
    const keys = error.keyPattern || {};
    let message = 'A matching record already exists.';
    if (keys.email) message = 'Email is already registered.';
    if (keys.doctorId && keys.timeSlot) message = 'This doctor already has an appointment in that slot.';
    return res.status(409).json({ success: false, message });
  }
  if (error.name === 'CastError' || error.type === 'entity.parse.failed') {
    const message = error.name === 'CastError' ? 'Invalid record ID.' : 'Invalid JSON body.';
    return res.status(400).json({ success: false, message });
  }

  console.error(error);
  res.status(500).json({ success: false, message: 'An unexpected server error occurred.' });
}

module.exports = { notFound, errorHandler };
