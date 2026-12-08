require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');

const doctors = [
  { name: 'Dr. Anaya Shah', specialization: 'Dermatology', consultationFee: 700, isAvailable: true },
  { name: 'Dr. Kabir Mehta', specialization: 'General Medicine', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Riya Patel', specialization: 'Cardiology', consultationFee: 950, isAvailable: false }
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  try {
    for (const doctor of doctors) {
      await Doctor.updateOne({ name: doctor.name }, { $setOnInsert: doctor }, { upsert: true, runValidators: true });
    }
    console.log('Three doctor records are ready.');
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
