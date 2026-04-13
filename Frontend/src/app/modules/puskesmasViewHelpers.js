export function createAppointmentDeltaGetter(todayDate) {
  return function getAppointmentDelta(patient) {
    if (!patient.appointmentDate) {
      return null;
    }

    const appointment = new Date(patient.appointmentDate);
    if (Number.isNaN(appointment.getTime())) {
      return null;
    }

    const normalized = new Date(appointment.getFullYear(), appointment.getMonth(), appointment.getDate());
    return Math.round((normalized - todayDate) / (1000 * 60 * 60 * 24));
  };
}

export function matchesDateRange(dateValue, startDate, endDate) {
  if (!startDate && !endDate) {
    return true;
  }

  if (!dateValue) {
    return false;
  }

  const currentDate = new Date(dateValue);
  if (Number.isNaN(currentDate.getTime())) {
    return false;
  }

  const normalizedCurrent = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()).getTime();
  const normalizedStart = startDate ? new Date(startDate).getTime() : null;
  const normalizedEnd = endDate ? new Date(endDate).getTime() : null;

  if (normalizedStart !== null && normalizedCurrent < normalizedStart) {
    return false;
  }

  if (normalizedEnd !== null && normalizedCurrent > normalizedEnd) {
    return false;
  }

  return true;
}

export function getVisiblePageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const candidatePages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  return Array.from(candidatePages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);
}