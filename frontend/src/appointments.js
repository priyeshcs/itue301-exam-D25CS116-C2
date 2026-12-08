export const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export const statusLabels = {
  booked: 'Booked',
  'checked-in': 'Checked in',
  'in-consultation': 'In consultation',
  completed: 'Completed',
  cancelled: 'Cancelled'
};

export const visitLabels = { 'in-person': 'In person', video: 'Video' };

export const todayAtClinic = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format(new Date());

export function formatDate(date) {
  return date.slice(0, 10).split('-').reverse().join('/');
}
