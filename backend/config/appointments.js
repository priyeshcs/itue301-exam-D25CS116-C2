const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const visitTypes = ['in-person', 'video'];
const visitProgress = ['booked', 'checked-in', 'in-consultation', 'completed'];
const activeStatuses = [...visitProgress];
const statuses = [...activeStatuses, 'cancelled'];

module.exports = { timeSlots, visitTypes, visitProgress, activeStatuses, statuses };
