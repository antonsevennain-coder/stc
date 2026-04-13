const patientSubscribers = new Map();

function getPatientKey(patientId) {
  return String(Number(patientId));
}

export function subscribePatientLiveFeed(patientId, listener) {
  const key = getPatientKey(patientId);
  const listeners = patientSubscribers.get(key) || new Set();
  listeners.add(listener);
  patientSubscribers.set(key, listeners);

  return () => {
    const current = patientSubscribers.get(key);
    if (!current) {
      return;
    }

    current.delete(listener);

    if (current.size === 0) {
      patientSubscribers.delete(key);
    }
  };
}

export async function publishPatientLiveFeed(patientId) {
  const key = getPatientKey(patientId);
  const listeners = Array.from(patientSubscribers.get(key) || []);

  await Promise.allSettled(listeners.map((listener) => Promise.resolve(listener())));
}