const Doctor = require('../models/Doctor');

module.exports = async function requireDoctorProfile(req, res, next) {
  const doctor = await Doctor.findOne({ userId: req.user.id }).select('_id').lean();
  if (!doctor) {
    return res.status(403).json({
      success: false,
      message: 'Your account is not linked to a doctor profile. Ask the clinic administrator to link it.'
    });
  }

  req.doctorId = doctor._id;
  next();
};
