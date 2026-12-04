import { describe, expect, it } from 'vitest';
import { formatLamaMenunggu, hitungEpisode, statusTunggu, waktuAlert } from './alertTiming';

const JAM = 60 * 60 * 1000;
const sekarang = new Date('2026-12-04T10:00:00.000Z');
const lalu = (jam) => new Date(sekarang.getTime() - jam * JAM).toISOString();

describe('waktuAlert', () => {
  it('memakai createdAt bila ada', () => {
    expect(waktuAlert({ createdAt: '2026-12-04T09:00:00.000Z' }).toISOString()).toBe('2026-12-04T09:00:00.000Z');
  });

  it('membaca cap waktu lama dd/mm/yy, hh.mm sebagai waktu lokal', () => {
    const waktu = waktuAlert({ timestamp: '04/12/26, 20.58' });
    expect([waktu.getFullYear(), waktu.getMonth(), waktu.getDate(), waktu.getHours(), waktu.getMinutes()]).toEqual([2026, 11, 4, 20, 58]);
  });

  it('mengembalikan null bila waktu tidak terbaca', () => {
    expect(waktuAlert({ timestamp: 'kemarin' })).toBeNull();
  });
});

describe('formatLamaMenunggu', () => {
  it('menyusun label yang mudah dibaca', () => {
    expect(formatLamaMenunggu(30 * 1000)).toBe('kurang dari 1 menit');
    expect(formatLamaMenunggu(25 * 60 * 1000)).toBe('25 menit');
    expect(formatLamaMenunggu(3 * JAM + 10 * 60 * 1000)).toBe('3 jam 10 menit');
    expect(formatLamaMenunggu(52 * JAM)).toBe('2 hari 4 jam');
  });
});

describe('statusTunggu', () => {
  it('MERAH melewati batas setelah 1 jam', () => {
    expect(statusTunggu([{ level: 'MERAH', status: 'OPEN', createdAt: lalu(0.5) }], sekarang).lewatBatas).toBe(false);
    const lewat = statusTunggu([{ level: 'MERAH', status: 'OPEN', createdAt: lalu(1.5) }], sekarang);
    expect(lewat).toMatchObject({ lewatBatas: true, batasJam: 1, label: '1 jam 30 menit' });
  });

  it('KUNING baru melewati batas setelah 24 jam', () => {
    expect(statusTunggu([{ level: 'KUNING', status: 'OPEN', createdAt: lalu(20) }], sekarang).lewatBatas).toBe(false);
    expect(statusTunggu([{ level: 'KUNING', status: 'OPEN', createdAt: lalu(25) }], sekarang).lewatBatas).toBe(true);
  });

  it('kartu gabungan diukur dari alert terbuka tertua dan memakai batas MERAH bila ada', () => {
    const status = statusTunggu([
      { level: 'KUNING', status: 'OPEN', createdAt: lalu(3) },
      { level: 'MERAH', status: 'OPEN', createdAt: lalu(0.2) },
    ], sekarang);
    expect(status).toMatchObject({ batasJam: 1, lewatBatas: true, label: '3 jam' });
  });

  it('null bila tidak ada waktu yang terbaca', () => {
    expect(statusTunggu([{ level: 'MERAH', status: 'OPEN' }], sekarang)).toBeNull();
  });
});

describe('hitungEpisode', () => {
  it('menandai pasien dengan 3 alert dalam 24 jam yang masih ada alert terbuka', () => {
    const episode = hitungEpisode([
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(20) },
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(10) },
      { patientId: 7, status: 'OPEN', createdAt: lalu(1) },
    ]);
    expect(episode.get('7')).toMatchObject({ jumlah: 3 });
  });

  it('tidak menandai bila alert tersebar lebih dari 24 jam', () => {
    const episode = hitungEpisode([
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(40) },
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(20) },
      { patientId: 7, status: 'OPEN', createdAt: lalu(1) },
    ]);
    expect(episode.has('7')).toBe(false);
  });

  it('tidak menandai episode yang seluruh alertnya sudah ditutup', () => {
    const episode = hitungEpisode([
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(5) },
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(4) },
      { patientId: 7, status: 'RESOLVED', createdAt: lalu(3) },
    ]);
    expect(episode.size).toBe(0);
  });

  it('memisahkan pasien yang berbeda', () => {
    const episode = hitungEpisode([
      { patientId: 1, status: 'OPEN', createdAt: lalu(3) },
      { patientId: 2, status: 'OPEN', createdAt: lalu(2) },
      { patientId: 1, status: 'OPEN', createdAt: lalu(1) },
    ]);
    expect(episode.size).toBe(0);
  });
});
