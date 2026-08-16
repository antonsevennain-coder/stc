import { describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));

const { buildAppointmentReminders, buildMedicationReminders, parseReminderTimes } = await import('./localNotifications');

describe('parseReminderTimes', () => {
  it('membaca satu jam dan daftar jam', () => {
    expect(parseReminderTimes('08:00')).toEqual([{ hour: 8, minute: 0 }]);
    expect(parseReminderTimes('08:00, 20:30')).toEqual([{ hour: 8, minute: 0 }, { hour: 20, minute: 30 }]);
    expect(parseReminderTimes('08.00')).toEqual([{ hour: 8, minute: 0 }]);
  });

  it('mengabaikan nilai kosong dan jam tidak valid', () => {
    expect(parseReminderTimes('')).toEqual([]);
    expect(parseReminderTimes('-')).toEqual([]);
    expect(parseReminderTimes('25:00')).toEqual([]);
  });
});

describe('buildMedicationReminders', () => {
  it('membuat satu pengingat harian berulang per jadwal obat', () => {
    const reminders = buildMedicationReminders([
      { name: 'Amlodipine', dose: '10 mg', time: '08:00' },
      { name: 'Clopidogrel', dose: '75 mg', time: '08:00, 20:00' },
    ]);

    expect(reminders).toHaveLength(3);
    expect(reminders[0].schedule).toEqual({ on: { hour: 8, minute: 0 }, repeats: true, allowWhileIdle: true });
    expect(reminders[0].body).toContain('Amlodipine 10 mg');
    expect(new Set(reminders.map((item) => item.id)).size).toBe(3);
  });

  it('melewati obat tanpa jam', () => {
    expect(buildMedicationReminders([{ name: 'Atorvastatin', dose: '20 mg', time: '-' }])).toEqual([]);
  });
});

describe('buildAppointmentReminders', () => {
  const patient = {
    appointmentDate: '2026-08-20',
    appointmentTime: '09:00',
    followUpFacility: 'Puskesmas Pagaden',
  };

  it('menjadwalkan H-1 sore dan hari-H satu jam sebelum kontrol', () => {
    const reminders = buildAppointmentReminders(patient, new Date(2026, 7, 16, 10, 0, 0));

    expect(reminders).toHaveLength(2);
    expect(reminders[0].schedule.at).toEqual(new Date(2026, 7, 19, 18, 0, 0, 0));
    expect(reminders[1].schedule.at).toEqual(new Date(2026, 7, 20, 8, 0, 0, 0));
    expect(reminders[1].body).toContain('Puskesmas Pagaden');
  });

  it('membuang pengingat yang waktunya sudah lewat', () => {
    const reminders = buildAppointmentReminders(patient, new Date(2026, 7, 20, 8, 30, 0));

    expect(reminders).toHaveLength(0);
  });

  it('memakai jam 08:00 bila jadwal kontrol tanpa jam', () => {
    const reminders = buildAppointmentReminders(
      { appointmentDate: '2026-08-20' },
      new Date(2026, 7, 16, 10, 0, 0),
    );

    expect(reminders[1].schedule.at).toEqual(new Date(2026, 7, 20, 7, 0, 0, 0));
  });

  it('mengembalikan kosong bila tanggal kontrol belum ada', () => {
    expect(buildAppointmentReminders({}, new Date(2026, 7, 16))).toEqual([]);
  });
});
