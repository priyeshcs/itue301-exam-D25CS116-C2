const router = require('express').Router();
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const cache = new NodeCache({ stdTTL: 60 });
const doctorsKey = 'doctors:all';
let cacheVersion = 0;

router.get('/', async (req, res) => {
  const cachedDoctors = cache.get(doctorsKey);
  if (cachedDoctors !== undefined) {
    return res.set('X-Cache', 'HIT').json({ success: true, doctors: cachedDoctors });
  }
  const version = cacheVersion;
  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  // A read that started before an availability change cannot refill the invalidated cache.
  if (version === cacheVersion) cache.set(doctorsKey, doctors);
  res.set('X-Cache', 'MISS').json({ success: true, doctors });
});

router.patch('/:id', authGuard, authorize('doctor'), async (req, res) => {
  const suppliedAvailability = req.body?.isAvailable;
  if (suppliedAvailability !== undefined && typeof suppliedAvailability !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Availability must be a boolean.' });
  }
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, [
    { $set: { isAvailable: suppliedAvailability ?? { $not: ['$isAvailable'] } } }
  ], { returnDocument: 'after', updatePipeline: true });
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });
  cacheVersion++;
  cache.del(doctorsKey);
  res.json({ success: true, doctor });
});

module.exports = router;
