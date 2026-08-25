import { describe, expect, it } from 'vitest';
import { evaluateHealthData } from '../src/services/cdss.js';

// Daftar gejala pada formulir pasien (Frontend/src/app/clinicalSymptoms.js).
// Disalin di sini agar test gagal bila salah satu sisi diubah tanpa yang lain.
const PATIENT_SELF_SYMPTOMS = [
  'Pusing berputar/Pingsan',
  'Sesak napas',
  'Nyeri dada',
  'Mual atau muntah',
  'Lemas/lelah berlebihan',
  'Bengkak kaki',
];

// Gejala pada formulir pasien yang langsung memicu alert MERAH.
const PATIENT_SYMPTOMS_MERAH = ['Pusing berputar/Pingsan', 'Sesak napas', 'Nyeri dada'];
// Hanya bermakna bersama tensi rendah, bukan gejala bahaya mandiri.
const PATIENT_SYMPTOMS_CONDITIONAL = ['Lemas/lelah berlebihan'];
// Belum masuk aturan mana pun (isu I-3 dokumen algoritma alert).
const PATIENT_SYMPTOMS_WITHOUT_RULE = ['Mual atau muntah', 'Bengkak kaki'];

const pasien = { id: 1, name: 'Ny. Uji', warningSigns: [] };

function evaluasi(data) {
  return evaluateHealthData(pasien, { adherence: 'Ya', ...data }, 'Test');
}

describe('hipotensi simptomatik', () => {
  it('memicu alert kuning untuk gejala lemas yang dilaporkan pasien', () => {
    const alerts = evaluasi({ sys: 85, dia: 55, symptoms: ['Lemas/lelah berlebihan'] });
    const hipotensi = alerts.filter((a) => a.message.includes('Hipotensi'));

    expect(hipotensi).toHaveLength(1);
    expect(hipotensi[0].level).toBe('KUNING');
  });

  it('memicu alert kuning untuk gejala pusing/pingsan', () => {
    const alerts = evaluasi({ sys: 85, dia: 55, symptoms: ['Pusing berputar/Pingsan'] });

    expect(alerts.some((a) => a.message.includes('Hipotensi'))).toBe(true);
  });

  it('tidak memicu bila tensi normal', () => {
    const alerts = evaluasi({ sys: 120, dia: 80, symptoms: ['Lemas/lelah berlebihan'] });

    expect(alerts.some((a) => a.message.includes('Hipotensi'))).toBe(false);
  });
});

describe('kosakata gejala formulir pasien', () => {
  it('daftar gejala pasien tercakup seluruhnya oleh klasifikasi test ini', () => {
    const terklasifikasi = [
      ...PATIENT_SYMPTOMS_MERAH,
      ...PATIENT_SYMPTOMS_CONDITIONAL,
      ...PATIENT_SYMPTOMS_WITHOUT_RULE,
    ];

    expect([...PATIENT_SELF_SYMPTOMS].sort()).toEqual([...terklasifikasi].sort());
  });

  it('gejala bahaya pada formulir pasien menghasilkan alert merah', () => {
    PATIENT_SYMPTOMS_MERAH.forEach((gejala) => {
      const alerts = evaluasi({ sys: 120, dia: 80, symptoms: [gejala] });
      const terkait = alerts.filter((a) => a.message.includes(gejala));

      expect(terkait.length, `gejala "${gejala}" tidak dikenali CDSS`).toBeGreaterThan(0);
      expect(terkait.some((a) => a.level === 'MERAH')).toBe(true);
    });
  });

  it('gejala kondisional hanya memicu alert saat tensi rendah', () => {
    PATIENT_SYMPTOMS_CONDITIONAL.forEach((gejala) => {
      expect(evaluasi({ sys: 120, dia: 80, symptoms: [gejala] })).toHaveLength(0);
      expect(evaluasi({ sys: 85, dia: 55, symptoms: [gejala] }).length).toBeGreaterThan(0);
    });
  });

  it('gejala tanpa aturan tidak memicu alert apa pun', () => {
    PATIENT_SYMPTOMS_WITHOUT_RULE.forEach((gejala) => {
      const alerts = evaluasi({ sys: 120, dia: 80, symptoms: [gejala] });

      expect(alerts, `gejala "${gejala}" seharusnya belum punya aturan`).toHaveLength(0);
    });
  });

  it('warning sign personal pasien tetap memicu alert merah', () => {
    const alerts = evaluateHealthData(
      { id: 2, name: 'Tn. Uji', warningSigns: ['Bengkak kaki'] },
      { sys: 120, dia: 80, adherence: 'Ya', symptoms: ['Bengkak kaki'] },
      'Test',
    );

    expect(alerts.some((a) => a.level === 'MERAH')).toBe(true);
  });
});

describe('ambang klinis utama', () => {
  it.each([
    [{ sys: 185, dia: 95 }, 'MERAH', 'Hipertensi Emergensi'],
    [{ sys: 165, dia: 95 }, 'KUNING', 'Tekanan Darah Tinggi'],
    [{ sys: 120, dia: 80, gds: 320 }, 'MERAH', 'Hiperglikemia Berat'],
    [{ sys: 120, dia: 80, gds: 260 }, 'KUNING', 'Gula Darah Tinggi'],
    [{ sys: 120, dia: 80, gds: 60 }, 'MERAH', 'Hipoglikemia'],
    [{ sys: 120, dia: 80, cholesterol: 250 }, 'MERAH', 'Kolesterol Tinggi'],
    [{ sys: 120, dia: 80, cholesterol: 210 }, 'KUNING', 'Kolesterol Borderline'],
  ])('%o menghasilkan %s', (data, level, potongan) => {
    const alerts = evaluasi(data);
    const cocok = alerts.filter((a) => a.message.includes(potongan));

    expect(cocok).toHaveLength(1);
    expect(cocok[0].level).toBe(level);
  });

  it('ketidakpatuhan obat memicu alert kuning beserta alasannya', () => {
    const alerts = evaluateHealthData(
      pasien,
      { sys: 120, dia: 80, adherence: 'Tidak', nonAdherenceReason: 'Obat habis' },
      'Test',
    );
    const kepatuhan = alerts.filter((a) => a.message.includes('KEPATUHAN'));

    expect(kepatuhan).toHaveLength(1);
    expect(kepatuhan[0].level).toBe('KUNING');
    expect(kepatuhan[0].message).toContain('Obat habis');
  });
});
