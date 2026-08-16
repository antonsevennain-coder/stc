import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

// Rentang id khusus STC supaya pengingat lama bisa dibersihkan tanpa menyentuh
// notifikasi lain yang mungkin dijadwalkan aplikasi.
const MEDICATION_ID_START = 4100;
const MEDICATION_ID_END = 4179;
const APPOINTMENT_ID_DAY_BEFORE = 4180;
const APPOINTMENT_ID_SAME_DAY = 4181;
const STC_ID_MIN = MEDICATION_ID_START;
const STC_ID_MAX = APPOINTMENT_ID_SAME_DAY;

const MAX_MEDICATION_REMINDERS = MEDICATION_ID_END - MEDICATION_ID_START + 1;
const DAY_BEFORE_REMINDER_HOUR = 18;
const SAME_DAY_LEAD_MINUTES = 60;
const DEFAULT_APPOINTMENT_HOUR = 8;

export function isReminderSupported() {
  return Capacitor.isNativePlatform();
}

// Menerima '08:00', '08.00', atau daftar seperti '08:00, 20:00'.
export function parseReminderTimes(value) {
  return String(value || '')
    .split(/[,;/]/)
    .map((part) => part.trim().match(/^(\d{1,2})[:.](\d{2})$/))
    .filter(Boolean)
    .map((match) => ({ hour: Number(match[1]), minute: Number(match[2]) }))
    .filter(({ hour, minute }) => hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59);
}

export function buildMedicationReminders(medications = []) {
  const reminders = [];

  medications.forEach((medication) => {
    parseReminderTimes(medication?.time).forEach(({ hour, minute }) => {
      if (reminders.length >= MAX_MEDICATION_REMINDERS) {
        return;
      }

      const dose = [medication?.name, medication?.dose].filter(Boolean).join(' ');

      reminders.push({
        id: MEDICATION_ID_START + reminders.length,
        title: 'Waktunya minum obat',
        body: dose ? `${dose} dijadwalkan sekarang.` : 'Ada obat yang dijadwalkan sekarang.',
        schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
      });
    });
  });

  return reminders;
}

export function buildAppointmentReminders(patient, now = new Date()) {
  if (!patient?.appointmentDate) {
    return [];
  }

  const [year, month, day] = String(patient.appointmentDate).split('-').map(Number);

  if (!year || !month || !day) {
    return [];
  }

  const [appointmentHour, appointmentMinute] = (() => {
    const parsed = parseReminderTimes(patient.appointmentTime)[0];
    return parsed ? [parsed.hour, parsed.minute] : [DEFAULT_APPOINTMENT_HOUR, 0];
  })();

  const facility = patient.followUpFacility || 'fasilitas tindak lanjut';
  const timeLabel = patient.appointmentTime ? ` pukul ${patient.appointmentTime}` : '';

  const dayBefore = new Date(year, month - 1, day - 1, DAY_BEFORE_REMINDER_HOUR, 0, 0, 0);
  const sameDay = new Date(year, month - 1, day, appointmentHour, appointmentMinute, 0, 0);
  sameDay.setMinutes(sameDay.getMinutes() - SAME_DAY_LEAD_MINUTES);

  return [
    {
      id: APPOINTMENT_ID_DAY_BEFORE,
      title: 'Kontrol besok',
      body: `Besok${timeLabel} Anda dijadwalkan kontrol di ${facility}.`,
      schedule: { at: dayBefore, allowWhileIdle: true },
    },
    {
      id: APPOINTMENT_ID_SAME_DAY,
      title: 'Kontrol hari ini',
      body: `Bersiap berangkat ke ${facility}${timeLabel}.`,
      schedule: { at: sameDay, allowWhileIdle: true },
    },
  ].filter((reminder) => reminder.schedule.at.getTime() > now.getTime());
}

async function ensurePermission() {
  const current = await LocalNotifications.checkPermissions();

  if (current.display === 'granted') {
    return true;
  }

  if (current.display === 'denied') {
    return false;
  }

  const requested = await LocalNotifications.requestPermissions();
  return requested.display === 'granted';
}

async function cancelStcReminders() {
  const pending = await LocalNotifications.getPending();
  const ours = (pending.notifications || []).filter(
    (notification) => notification.id >= STC_ID_MIN && notification.id <= STC_ID_MAX,
  );

  if (ours.length > 0) {
    await LocalNotifications.cancel({ notifications: ours.map((notification) => ({ id: notification.id })) });
  }
}

/**
 * Menjadwalkan ulang pengingat obat harian dan pengingat kontrol (H-1 dan hari-H)
 * untuk satu pasien. Aman dipanggil berulang: jadwal lama STC dibersihkan dulu.
 * Di web tidak melakukan apa pun karena plugin hanya tersedia di aplikasi Android.
 */
export async function syncPatientReminders(patient) {
  if (!isReminderSupported() || !patient) {
    return { scheduled: 0, reason: 'unsupported' };
  }

  try {
    if (!(await ensurePermission())) {
      return { scheduled: 0, reason: 'permission-denied' };
    }

    await cancelStcReminders();

    const notifications = [
      ...buildMedicationReminders(patient.medications || []),
      ...buildAppointmentReminders(patient),
    ];

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }

    return { scheduled: notifications.length, reason: 'ok' };
  } catch (error) {
    // Pengingat bersifat tambahan: kegagalan menjadwalkan tidak boleh menjatuhkan modul pasien.
    console.warn('Gagal menjadwalkan pengingat STC', error);
    return { scheduled: 0, reason: 'error' };
  }
}
