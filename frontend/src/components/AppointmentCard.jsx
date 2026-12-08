import { formatDate, statusLabels, visitLabels } from '../appointments';

const statusColors = {
  booked: 'badge-blue',
  'checked-in': 'badge-teal',
  'in-consultation': 'badge-orange',
  completed: 'badge-green',
  cancelled: 'badge-grey'
};

export default function AppointmentCard({
  appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel, cancelling, patientName, children
}) {
  return (
    <article className="appointment-card">
      <div className="appointment-top">
        <span className={`badge ${statusColors[status]}`}>{statusLabels[status]}</span>
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </div>
      <h2>{patientName ?? doctorName}</h2>
      <p className="appointment-number">{appointmentNo}</p>
      <dl className="appointment-details">
        <div><dt>Date</dt><dd>{formatDate(date)}</dd></div>
        <div><dt>Time</dt><dd>{timeSlot}</dd></div>
        <div><dt>Visit type</dt><dd>{visitLabels[visitType]}</dd></div>
        <div><dt>Fee</dt><dd>₹{fee.toLocaleString('en-IN')}</dd></div>
      </dl>
      {status === 'booked' && onCancel && (
        <button className="outline-button cancel-button" type="button" disabled={cancelling}
          onClick={() => onCancel(appointmentNo)}>
          {cancelling ? 'Cancelling…' : 'Cancel'}
        </button>
      )}
      {children}
    </article>
  );
}
