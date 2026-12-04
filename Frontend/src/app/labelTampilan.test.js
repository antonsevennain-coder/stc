import { describe, expect, it } from 'vitest';
import { labelSumberData, labelSumberObat } from './labelTampilan';

describe('label tampilan sumber', () => {
  it('mengganti penanda RS discharge pada obat tanpa mengubah sumber lain', () => {
    expect(labelSumberObat('RS discharge')).toBe('Resep pulang RS');
    expect(labelSumberObat('')).toBe('Resep pulang RS');
    expect(labelSumberObat('Puskesmas Sukarahayu')).toBe('Puskesmas Sukarahayu');
  });

  it('mengganti akhiran (RS discharge) pada sumber data vital', () => {
    expect(labelSumberData('RSUD Subang (RS discharge)')).toBe('RSUD Subang (saat pulang)');
    expect(labelSumberData('RS discharge')).toBe('Data pulang RS');
    expect(labelSumberData('Kader Bu Nunu')).toBe('Kader Bu Nunu');
  });
});
