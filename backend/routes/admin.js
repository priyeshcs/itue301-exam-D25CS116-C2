const router = require('express').Router();
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const adminOnly = [authGuard, authorize('admin')];
const userFields = 'name email role isActive';
const managedRoles = ['patient', 'doctor'];

router.get('/users', adminOnly, async (req, res) => {
  const users = await User.find().select(userFields).sort({ name: 1, _id: 1 }).lean();
  res.json({ success: true, users });
});

router.patch('/users/:id', adminOnly, async (req, res) => {
  const { role, isActive } = req.body || {};
  if (role === undefined && isActive === undefined) {
    return res.status(400).json({ success: false, message: 'Provide a role or account status.' });
  }
  if (role !== undefined && !managedRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Choose the patient or doctor role.' });
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Account status must be a boolean.' });
  }
  const changes = {
    ...(role !== undefined && { role }),
    ...(isActive !== undefined && { isActive })
  };
  const target = { _id: req.params.id, role: { $in: managedRoles } };
  const differences = Object.entries(changes).map(([field, value]) => ({ [field]: { $ne: value } }));
  const updated = await User.findOneAndUpdate(
    { ...target, $or: differences },
    { $set: changes, $inc: { sessionVersion: 1 } },
    { returnDocument: 'after', runValidators: true }
  ).select(userFields);
  if (updated) return res.json({ success: true, user: updated });

  const existing = await User.findById(req.params.id).select(userFields);
  if (!existing) return res.status(404).json({ success: false, message: 'User not found.' });
  if (existing.role === 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator accounts are protected.' });
  }
  res.json({ success: true, user: existing });
});

module.exports = router;
