import React, { useEffect, useRef, useState } from 'react';
import { CheckSquare, X } from 'lucide-react';

export const RESOLUTION_NOTE_MIN_LENGTH = 10;

// Frasa yang paling sering dipakai perawat Perkesmas; menambah, bukan mengganti, isi catatan.
const TINDAKAN_CEPAT = [
  'Pasien/keluarga sudah ditelepon',
  'Tensi/gula darah diukur ulang',
  'Kunjungan kader dijadwalkan',
  'Edukasi kepatuhan obat diberikan',
  'Kontrol dipercepat dijadwalkan',
  'Dirujuk ke IGD/RS',
];

/**
 * Dialog penutupan alert. Kesepakatan workshop Pekan 5: alert hanya boleh ditutup bila
 * tindak lanjutnya terdokumentasi, jadi catatan tindakan wajib diisi.
 */
export default function ResolveAlertDialog({ open, patientName, alerts = [], episode = null, submitting, errorMessage, onSubmit, onClose }) {
  const [catatan, setCatatan] = useState('');
  const areaRef = useRef(null);

  useEffect(() => {
    if (open) {
      setCatatan('');
      window.setTimeout(() => areaRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  const panjang = catatan.trim().length;
  const cukup = panjang >= RESOLUTION_NOTE_MIN_LENGTH;

  const tambahFrasa = (frasa) => {
    setCatatan((sekarang) => {
      const isi = sekarang.trim();
      if (isi.includes(frasa)) return sekarang;
      return isi ? `${isi}. ${frasa}` : frasa;
    });
    areaRef.current?.focus();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="judul-tutup-alert">
      <div className="w-full max-w-lg rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="judul-tutup-alert" className="text-base font-bold text-slate-900">Tutup alert{patientName ? ` — ${patientName}` : ''}</h2>
            <p className="mt-0.5 text-sm text-slate-500">Alert hanya boleh ditutup setelah tindak lanjutnya dicatat.</p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Batal">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {alerts.length > 0 && (
            <ul className="space-y-1.5">
              {alerts.map((alert) => (
                <li key={alert.id} className={`rounded-lg border px-3 py-2 text-sm ${alert.level === 'MERAH' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                  <span className="font-bold">{alert.level}</span> · {alert.message}
                </li>
              ))}
            </ul>
          )}

          {episode && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              <p className="font-bold">Episode perburukan: {episode.jumlah} alert dalam 24 jam</p>
              <p className="mt-0.5">Sesuai algoritma klinis, jangan ditutup satu per satu. Catat hasil asesmen menyeluruh pasien sebelum menutup.</p>
            </div>
          )}

          <div>
            <label htmlFor="catatan-tindakan" className="mb-1.5 block text-sm font-semibold text-slate-700">Catatan tindakan yang sudah dilakukan</label>
            <textarea
              id="catatan-tindakan"
              ref={areaRef}
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="Contoh: Pasien ditelepon, tensi ulang 150/90, obat diminum teratur, kunjungan kader dijadwalkan besok."
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
            <p className={`mt-1 text-xs ${cukup ? 'text-emerald-600' : 'text-slate-500'}`}>
              {cukup ? 'Catatan cukup.' : `Minimal ${RESOLUTION_NOTE_MIN_LENGTH} karakter (${panjang}/${RESOLUTION_NOTE_MIN_LENGTH}).`}
            </p>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-500">Tambahkan cepat</p>
            <div className="flex flex-wrap gap-1.5">
              {TINDAKAN_CEPAT.map((frasa) => (
                <button key={frasa} type="button" onClick={() => tambahFrasa(frasa)} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700">
                  + {frasa}
                </button>
              ))}
            </div>
          </div>

          {errorMessage && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={submitting} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSubmit(catatan.trim())}
            disabled={!cukup || submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <CheckSquare className="h-4 w-4" /> {submitting ? 'Menyimpan...' : alerts.length > 1 ? `Tutup ${alerts.length} alert` : 'Tutup alert'}
          </button>
        </div>
      </div>
    </div>
  );
}
