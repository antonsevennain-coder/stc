import { describe, expect, it } from 'vitest';
import { BATAS_WAJAR, nilaiAtauKosong, periksaNilaiKlinis } from './clinicalRanges';
import { BATAS_WAJAR as BATAS_BACKEND } from '../../../backend/src/validators/patientSchemas.js';

describe('batas nilai wajar', () => {
  it('identik dengan batas di backend', () => {
    expect(BATAS_WAJAR).toEqual(BATAS_BACKEND);
  });

  it('menolak salah ketik dan angka tertukar', () => {
    expect(periksaNilaiKlinis({ sys: 1800, dia: 90 }).galat.length).toBeGreaterThan(0);
    expect(periksaNilaiKlinis({ sys: 80, dia: 130 }).galat.join(' ')).toContain('tertukar');
    expect(periksaNilaiKlinis({ sys: '', dia: 80 }).galat.join(' ')).toContain('wajib');
    expect(periksaNilaiKlinis({ sys: 130, dia: 80, gds: 5 }).galat.length).toBeGreaterThan(0);
  });

  it('menerima isian opsional kosong sebagai tidak diukur', () => {
    expect(periksaNilaiKlinis({ sys: 130, dia: 80, gds: '', cholesterol: undefined })).toEqual({ galat: [], perluCekUlang: [] });
  });

  it('meminta cek ulang untuk nilai di luar rentang umum tanpa menolaknya', () => {
    const hasil = periksaNilaiKlinis({ sys: 186, dia: 104, gds: 65 });
    expect(hasil.galat).toEqual([]);
    expect(hasil.perluCekUlang).toEqual(['Sistolik 186', 'GDS 65']);
  });

  it('nilaiAtauKosong tidak mengisi nilai lama', () => {
    expect(nilaiAtauKosong('')).toBeUndefined();
    expect(nilaiAtauKosong('0')).toBeUndefined();
    expect(nilaiAtauKosong('176')).toBe(176);
    expect(nilaiAtauKosong('62.5', Number.parseFloat)).toBe(62.5);
  });
});
