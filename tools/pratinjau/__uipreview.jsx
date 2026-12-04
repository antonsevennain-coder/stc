import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import ModulPuskesmas from './app/modules/ModulPuskesmas';
import ModulKader from './app/modules/ModulKader';
import ModulPasien from './app/modules/ModulPasien';
import ModulRS from './app/modules/ModulRS';

const hari = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const pasien = (id, name, risk, offset) => ({
  id, name, risk, age: 60 + id, nik: `32130${id}0101700${id}`, diagnosis: 'Hipertensi dan Diabetes Melitus Tipe 2',
  sourceHospital: 'RSUD Subang', followUpFacility: 'Puskesmas Sukarahayu', appointmentDate: hari(offset), appointmentTime: '09:00',
  sys: 148, dia: 92, gds: 176, cholesterol: 214, lace: 11, workflowStatus: 'followup_active', kaderName: 'Bu Nunu',
  visitStatus: 'BELUM_DIKUNJUNGI', lastUpdate: hari(-1), medicationTracker: {}, warningSigns: [],
  diet: 'Rendah garam', activityLimit: 'Jalan kaki 15 menit', followUpNotes: 'Kontrol tensi tiap pagi',
  vitalHistory: [{ date: hari(-6), sourceUnit: 'RSUD Subang (RS discharge)', sys: 148, dia: 92 }],
  medications: [
    { name: 'Amlodipine', dose: '10 mg', route: 'Oral', freq: '1x sehari', time: '08:00', duration: '30 hari', sourceLabel: 'RS discharge' },
    { name: 'Metformin', dose: '500 mg', route: 'Oral', freq: '2x sehari', time: '07:00, 19:00', duration: '30 hari', sourceLabel: 'RS discharge' },
  ],
});
const daftar = [pasien(1, 'Ny. Contoh Satu', 'TINGGI', 2), pasien(2, 'Tn. Contoh Dua', 'SEDANG', 5)];
const jamLalu = (n) => new Date(Date.now() - n * 3600000).toISOString();
// Pasien 1: tiga alert dalam 24 jam (dua sudah ditutup) → episode perburukan; MERAH menunggu >1 jam.
const alerts = [
  { id: 9, patientId: 1, patientName: 'Ny. Contoh Satu', status: 'OPEN', level: 'MERAH', message: 'EMERGENCY: Hipertensi Emergensi (TD 186/104) - Rujuk IGD Segera', actionType: 'REFER_TO_HOSPITAL', escalationTarget: 'IGD/RS', recommendedAction: 'Rujuk segera', recipients: [], timestamp: hari(0), createdAt: jamLalu(2.2) },
  { id: 7, patientId: 1, patientName: 'Ny. Contoh Satu', status: 'RESOLVED', level: 'KUNING', message: 'Tekanan darah tinggi (TD 164/98)', actionType: 'FOLLOW_UP', recipients: [], timestamp: hari(0), createdAt: jamLalu(9) },
  { id: 8, patientId: 1, patientName: 'Ny. Contoh Satu', status: 'RESOLVED', level: 'KUNING', message: 'Tekanan darah tinggi (TD 168/100)', actionType: 'FOLLOW_UP', recipients: [], timestamp: hari(0), createdAt: jamLalu(5) },
  { id: 10, patientId: 2, patientName: 'Tn. Contoh Dua', status: 'OPEN', level: 'KUNING', message: 'KEPATUHAN: Pasien tidak minum obat. Alasan: Obat habis', actionType: 'MEDICATION_COUNSELING', escalationTarget: 'Monitoring Puskesmas', recommendedAction: 'Konseling', recipients: [], timestamp: hari(0), createdAt: jamLalu(3) },
];
const noop = () => {};
const isi = (input, nilai) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, nilai);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const klik = (teks, cocokPersis = false) => {
  const b = [...document.querySelectorAll('button')].find((e) => (cocokPersis ? e.textContent.trim() === teks : e.textContent.includes(teks)));
  if (b) b.click();
  return !!b;
};

// Layar dipilih lewat ?layar= agar dapat ditangkap otomatis oleh Chrome headless.
function Pratinjau() {
  const layar = new URLSearchParams(window.location.search).get('layar') || 'puskesmas-alert';
  useEffect(() => {
    const t1 = setTimeout(() => {
      if (layar === 'puskesmas-alert' || layar === 'puskesmas-tutup') klik('Alert & Rujukan');
      if (layar === 'kader-kunjungan') klik('Kunjungan', true);
      if (layar === 'pasien-periksa' || layar === 'pasien-cekulang') klik('Periksa', true);
      if (layar === 'rs-discharge') klik('Form E-Discharge Planning');
    }, 400);
    const t2 = setTimeout(() => {
      if (layar === 'puskesmas-tutup') { klik('Tandai Selesai'); }
      if (layar === 'kader-kunjungan') {
        document.querySelectorAll('section').forEach((s) => { if (s.innerText.includes('Tanda bahaya saat kunjungan')) s.scrollIntoView({ block: 'center' }); });
      }
      if (layar === 'pasien-cekulang') {
        // Sistolik 186 dan GDS 65 sah tetapi ekstrem → dialog konfirmasi meminta cek ulang.
        const masukan = [...document.querySelectorAll('input[type="number"]')];
        isi(masukan[0], '186'); isi(masukan[1], '104'); isi(masukan[2], '65');
        setTimeout(() => { document.querySelector('form')?.requestSubmit(); }, 150);
      }
      document.body.dataset.siap = '1';
    }, 1000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [layar]);

  if (layar.startsWith('puskesmas')) {
    return <div className="p-4 bg-slate-50 min-h-screen"><ModulPuskesmas patients={daftar} alerts={alerts} resolveAlert={async () => {}} syncLog={[]} evaluateHealthData={() => []}
      currentUser={{ displayName: 'Perawat Perkesmas', username: 'pkm' }} assignableKaders={[]} onUpdateOwnProfile={noop} onUpdateWorkflowStatus={noop}
      onUpdateKaderAssignment={noop} onAddTherapyChange={noop} onUpdatePuskesmasMedication={noop} onStopPuskesmasMedication={noop}
      onReactivatePuskesmasMedication={noop} onRespondExpeditedControl={noop} onUpdateSyncLogStatus={noop} /></div>;
  }
  if (layar.startsWith('kader')) {
    return <ModulKader patients={daftar} alerts={alerts} syncLog={[]} currentUser={{ displayName: 'Kader Contoh', username: 'kader' }}
      evaluateHealthData={() => []} onUpdateVisitStatus={noop} onRequestExpeditedControl={async () => ({})} onLogout={noop} />;
  }
  if (layar.startsWith('pasien')) {
    return <ModulPasien patients={[daftar[0], daftar[0]]} alerts={alerts} syncLog={[]} selfCheckEntries={[]} currentUser={{ displayName: 'Ny. Contoh Satu', username: 'pasien' }}
      evaluateHealthData={() => []} onUpdateMedicationTracker={noop} onUpdateSelfCheckDraft={async () => {}} onMarkBackendAlertsRead={noop}
      onUnreadBackendAlertsChange={noop} onRequestExpeditedControl={async () => ({})} onLogout={noop} />;
  }
  return <div className="p-4 bg-slate-50 min-h-screen"><ModulRS onDischarge={noop} patients={daftar} syncLog={[]} currentUser={{ displayName: 'Perawat RS', username: 'rs', role: 'rs' }}
    onUpdateOwnProfile={noop} onUpdateWorkflowStatus={noop} onUpdateSyncLogStatus={noop} /></div>;
}
ReactDOM.createRoot(document.getElementById('root')).render(<Pratinjau />);
