require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

async function linkDoctor() {
  const [email, doctorName] = process.argv.slice(2);
  if (!email || !doctorName) {
    throw new Error('Usage: node scripts/linkDoctor.js <account-email> "<doctor name>"');
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    await Doctor.init();
    const user = await User.findOne({ email: email.trim().toLowerCase(), role: 'doctor' }).select('_id');
    if (!user) throw new Error('Register the account and set its role to doctor in MongoDB first.');

    const profiles = await Doctor.find({ name: doctorName.trim() }).select('_id').limit(2);
    if (profiles.length !== 1) throw new Error('Expected one doctor profile with that exact name.');

    const profile = await Doctor.findOneAndUpdate(
      { _id: profiles[0]._id, $or: [{ userId: { $exists: false } }, { userId: user._id }] },
      { $set: { userId: user._id } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!profile) throw new Error('That doctor profile is already linked to a different account.');

    console.log(`Linked ${email} to ${profile.name}.`);
  } finally {
    await mongoose.disconnect();
  }
}

linkDoctor().catch(error => {
  console.error(error.code === 11000 ? 'That account is already linked to another doctor profile.' : error.message);
  process.exitCode = 1;
});
