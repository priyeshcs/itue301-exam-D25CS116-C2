require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');
const requestLogger = require('./middleware/requestLogger');
const { notFound, errorHandler } = require('./middleware/errorHandler');

require('./listeners/reminderListener');

const app = express();
app.use(requestLogger);
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/doctors', require('./routes/doctors'));
app.use('/api/v1/appointments', require('./routes/appointments'));
app.use('/api/v1/admin', require('./routes/admin'));
app.use(notFound);
app.use(errorHandler);

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error('Set MONGO_URI and JWT_SECRET in backend/.env.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => console.log(`MediSlot API listening on port ${port}`));
}

start().catch(error => {
  console.error('API startup failed:', error.message);
  process.exit(1);
});
