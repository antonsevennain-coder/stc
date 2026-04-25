import React, { useCallback, useEffect, useMemo } from 'react';
import { Activity, Printer } from 'lucide-react';
import { findPuskesmasByName, formatPatientAddress, getLaceAcuteAdmissionLabel, getLaceComorbidityLabel, getLaceEmergencyVisitLabel, getLaceLosRangeLabel } from '../helpers';
import { formatMedicationSchedule, normalizeMedicationRoute } from '../medicationRoutes';

function buildResumePdfTitle(patientName) {
  const safePatientName = String(patientName || 'Pasien')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return `Resume Discharge planning-${safePatientName || 'Pasien'}`;
}

export default function RsDischargeSummary({ dischargedPatient, printHeader, onBack, autoPrint = false }) {
  const printTitle = useMemo(() => buildResumePdfTitle(dischargedPatient?.name), [dischargedPatient?.name]);
  const accessAccountLabel = dischargedPatient?.accessAccount?.mode === 'keluarga' ? 'Keluarga' : 'Pasien';

  useEffect(() => {
    const previousTitle = document.title;
    document.title = printTitle;

    return () => {
      document.title = previousTitle;
    };
  }, [printTitle]);

  const handlePrint = useCallback(() => {
    document.title = printTitle;
    window.print();
  }, [printTitle]);

  useEffect(() => {
    if (!autoPrint) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      handlePrint();
    }, 180);

    return () => window.clearTimeout(timeoutId);
  }, [autoPrint, handlePrint]);

  return (
    <div className="discharge-summary-print-root animate-in fade-in slide-in-from-bottom-4 duration-500 print:animate-none">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 max-w-4xl mx-auto print:max-w-none print:rounded-none print:border-none print:p-0 print:shadow-none">
        <div className="flex justify-between items-center mb-8 print:hidden border-b pb-4">
          <h2 className="text-xl font-bold text-slate-800">Resume Discharge Berhasil Dibuat</h2>
          <div className="flex gap-3">
            <button onClick={onBack} className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
              Kembali ke Form
            </button>
            <button onClick={handlePrint} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 transition-colors shadow-sm">
              <Printer className="w-4 h-4" /> Cetak / Simpan PDF
            </button>
          </div>
        </div>

        {dischargedPatient.accessAccount && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 print:hidden">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Akun Mobile Otomatis</p>
            <h3 className="mt-2 text-lg font-black text-slate-900">Akun {accessAccountLabel} berhasil dibuat</h3>
            <p className="mt-2 text-sm text-slate-600">Catat kredensial ini sekarang. Password sementara hanya ditampilkan sekali setelah discharge berhasil disimpan.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Nama Akun</p>
                <p className="mt-1 font-bold text-slate-900">{dischargedPatient.accessAccount.displayName}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Username</p>
                <p className="mt-1 font-mono font-bold text-slate-900">{dischargedPatient.accessAccount.username}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Password Sementara</p>
                <p className="mt-1 font-mono font-bold text-slate-900">{dischargedPatient.accessAccount.temporaryPassword}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-emerald-800">User akan diminta mengganti password saat login pertama kali ke modul pasien.</p>
          </div>
        )}

        <div className="border-b-4 border-slate-800 pb-4 mb-6 flex items-start gap-4 print:mb-5 print:pb-3 print:border-b-[3px]">
          <div className="bg-slate-800 p-3 rounded-lg print:rounded-md print:p-2.5"><Activity className="w-8 h-8 text-white print:w-7 print:h-7" /></div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight print:text-[22px]">{printHeader.hospitalName}</h1>
            <p className="text-sm text-slate-600 font-medium print:text-[12px]">{printHeader.serviceLine}</p>
            <p className="text-xs text-slate-500 mt-1 print:text-[11px]">Unit: {printHeader.roleLabel} • Ekstensi/Hotline: {printHeader.extension}</p>
          </div>
        </div>

        <div className="space-y-6 text-sm text-slate-800 print:text-black">
          <div className="grid grid-cols-2 gap-4">
            <table className="w-full">
              <tbody>
                <tr><td className="w-1/3 py-1 text-slate-500 font-medium">Nama Pasien</td><td className="font-bold">: {dischargedPatient.name} ({dischargedPatient.age} Th)</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">Jenis Kelamin</td><td className="font-bold">: {dischargedPatient.gender || '-'}</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">NIK</td><td className="font-bold">: {dischargedPatient.nik}</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">No. HP</td><td className="font-bold">: {dischargedPatient.phone}</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">Alamat</td><td className="font-bold">: {formatPatientAddress(dischargedPatient) || '-'}</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">Pendamping</td><td className="font-bold">: {dischargedPatient.caregiverName || '-'} {dischargedPatient.caregiverPhone ? `(${dischargedPatient.caregiverPhone})` : ''}</td></tr>
              </tbody>
            </table>
            <table className="w-full">
              <tbody>
                <tr><td className="w-1/3 py-1 text-slate-500 font-medium">Tgl Masuk (MRS)</td><td className="font-bold">: {dischargedPatient.mrsDate}</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">Tgl Keluar (KRS)</td><td className="font-bold">: {dischargedPatient.krsDate} ({dischargedPatient.los} Hari)</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">Diagnosis Utama</td><td className="font-bold text-slate-900">: {dischargedPatient.diagnosis}</td></tr>
                <tr><td className="py-1 text-slate-500 font-medium">Dokter PJ</td><td className="font-bold">: {dischargedPatient.doctorName || '-'}</td></tr>
              </tbody>
            </table>
          </div>

          {(dischargedPatient.diagnosisDetail || dischargedPatient.secondaryDiagnosis || dischargedPatient.roomUnit) && (
            <div>
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1 mb-3 bg-slate-100 p-2 uppercase tracking-wider text-xs print:bg-slate-200 print:border-black">Ringkasan Klinis & Serah Terima</h3>
              <div className="grid grid-cols-2 gap-6 px-2">
                <div className="space-y-2">
                  <p><span className="font-semibold text-slate-600">Detail diagnosis:</span> {dischargedPatient.diagnosisDetail || '-'}</p>
                  <p><span className="font-semibold text-slate-600">Diagnosis sekunder:</span> {dischargedPatient.secondaryDiagnosis || '-'}</p>
                  <p><span className="font-semibold text-slate-600">Ruangan/Unit:</span> {dischargedPatient.roomUnit || '-'}</p>
                </div>
                <div className="space-y-2">
                  <p><span className="font-semibold text-slate-600">Status fungsional:</span> {dischargedPatient.functionalStatus || '-'}</p>
                  <p><span className="font-semibold text-slate-600">Kondisi pulang:</span> {dischargedPatient.dischargeCondition || '-'}</p>
                  <p><span className="font-semibold text-slate-600">Alergi:</span> {dischargedPatient.allergies || 'Tidak ada yang dicatat'}</p>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1 mb-3 bg-slate-100 p-2 uppercase tracking-wider text-xs print:bg-slate-200 print:border-black">Status Klinis Terakhir</h3>
            <div className="grid grid-cols-6 gap-4 px-2">
              <div><p className="text-slate-500 text-xs">Tekanan Darah (mmHg)</p><p className="font-bold">{dischargedPatient.sys} / {dischargedPatient.dia}</p></div>
              <div><p className="text-slate-500 text-xs">GDS (mg/dL)</p><p className="font-bold">{dischargedPatient.gds}</p></div>
              <div><p className="text-slate-500 text-xs">GDP (mg/dL)</p><p className="font-bold">{dischargedPatient.gdp ?? '-'}</p></div>
              <div><p className="text-slate-500 text-xs">HbA1c (%)</p><p className="font-bold">{dischargedPatient.hba1c ?? '-'}</p></div>
              <div><p className="text-slate-500 text-xs">Kolesterol (mg/dL)</p><p className="font-bold">{dischargedPatient.cholesterol ?? '-'}</p></div>
              <div><p className="text-slate-500 text-xs">Berat Badan & IMT</p><p className="font-bold">{dischargedPatient.weight} kg (IMT: {dischargedPatient.bmi})</p></div>
              <div><p className="text-slate-500 text-xs">Stratifikasi Risiko</p><p className="font-bold">Risiko {dischargedPatient.risk} (LACE: {dischargedPatient.laceScore})</p></div>
            </div>
            {dischargedPatient.laceComponents && (
              <div className="grid grid-cols-2 gap-4 px-2 mt-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                  <p><span className="font-semibold text-slate-600">L:</span> {dischargedPatient.laceComponents.los} poin ({getLaceLosRangeLabel(dischargedPatient.los)})</p>
                  <p><span className="font-semibold text-slate-600">A:</span> {dischargedPatient.laceComponents.acuteAdmission} poin ({getLaceAcuteAdmissionLabel(dischargedPatient.laceComponents.acuteAdmission)})</p>
                  <p><span className="font-semibold text-slate-600">C:</span> {dischargedPatient.laceComponents.comorbidity} poin ({getLaceComorbidityLabel(dischargedPatient.laceComponents.comorbidity)})</p>
                  <p><span className="font-semibold text-slate-600">E:</span> {dischargedPatient.laceComponents.emergencyVisits} poin ({getLaceEmergencyVisitLabel(dischargedPatient.laceComponents.emergencyVisits)})</p>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1 mb-3 bg-slate-100 p-2 uppercase tracking-wider text-xs print:bg-slate-200 print:border-black">Rencana Perawatan Transisi & Edukasi</h3>
            <div className="grid grid-cols-2 gap-6 px-2">
              <div>
                <p className="font-bold mb-2">1. Jadwal Kontrol di Puskesmas</p>
                <p className="pl-4">Tanggal : <span className="font-bold">{dischargedPatient.appointmentDate}</span></p>
                <p className="pl-4 mb-3">Waktu   : <span className="font-bold">{dischargedPatient.appointmentTime} WIB</span></p>
                <p className="pl-4 mb-2">Fasilitas: <span className="font-bold">{dischargedPatient.followUpFacility || '-'}</span></p>
                {findPuskesmasByName(dischargedPatient.followUpFacility) && (
                  <p className="pl-4 mb-3 text-xs text-slate-600">{findPuskesmasByName(dischargedPatient.followUpFacility).type} • {findPuskesmasByName(dischargedPatient.followUpFacility).address}</p>
                )}
                {dischargedPatient.followUpOverrideReason && <p className="pl-4 mb-3 text-xs text-amber-700 font-medium">Override fasilitas: {dischargedPatient.followUpOverrideReason}</p>}

                <p className="font-bold mb-1 mt-4">2. Modifikasi Gaya Hidup</p>
                <ul className="list-disc pl-8 space-y-1">
                  <li><span className="font-medium text-slate-600">Diet:</span> {dischargedPatient.diet}</li>
                  <li><span className="font-medium text-slate-600">Aktivitas:</span> {dischargedPatient.activityLimit}</li>
                  <li><span className="font-medium text-slate-600">Transport:</span> {dischargedPatient.transportPlan || '-'}</li>
                </ul>
              </div>

              <div>
                <p className="font-bold mb-2">3. Regimen Obat Pulang</p>
                <ul className="list-decimal pl-6 space-y-2">
                  {dischargedPatient.medications.map((m, i) => (
                    <li key={i} className="leading-snug">
                      <span className="font-bold">{normalizeMedicationRoute(m).name} {normalizeMedicationRoute(m).dose}</span><br />
                      Rute & aturan: <span className="font-semibold">{formatMedicationSchedule(normalizeMedicationRoute(m))}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {(dischargedPatient.carePlan || dischargedPatient.followUpNotes || dischargedPatient.comorbidities?.length || dischargedPatient.procedures?.length) && (
            <div>
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1 mb-3 bg-slate-100 p-2 uppercase tracking-wider text-xs print:bg-slate-200 print:border-black">Rencana Lanjutan & Faktor Pendukung</h3>
              <div className="grid grid-cols-2 gap-6 px-2">
                <div className="space-y-3">
                  <p><span className="font-semibold text-slate-600">Rencana perawatan:</span> {dischargedPatient.carePlan || '-'}</p>
                  <p><span className="font-semibold text-slate-600">Catatan follow-up:</span> {dischargedPatient.followUpNotes || '-'}</p>
                </div>
                <div className="space-y-3">
                  <p><span className="font-semibold text-slate-600">Komorbid:</span> {dischargedPatient.comorbidities?.length ? dischargedPatient.comorbidities.join(', ') : '-'}</p>
                  <p><span className="font-semibold text-slate-600">Prosedur/Edukasi di RS:</span> {dischargedPatient.procedures?.length ? dischargedPatient.procedures.join(', ') : '-'}</p>
                </div>
              </div>
            </div>
          )}

          {(dischargedPatient.dischargeChecklist?.length || dischargedPatient.educationChecklist?.length) && (
            <div>
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1 mb-3 bg-slate-100 p-2 uppercase tracking-wider text-xs print:bg-slate-200 print:border-black">Checklist Kesiapan Pulang</h3>
              <div className="grid grid-cols-2 gap-6 px-2">
                <div>
                  <p className="font-bold mb-2">Checklist discharge</p>
                  <ul className="list-disc pl-6 space-y-1">
                    {dischargedPatient.dischargeChecklist?.length ? dischargedPatient.dischargeChecklist.map((item) => <li key={item}>{item.replaceAll('_', ' ')}</li>) : <li>-</li>}
                  </ul>
                </div>
                <div>
                  <p className="font-bold mb-2">Checklist Edukasi</p>
                  <ul className="list-disc pl-6 space-y-1">
                    {dischargedPatient.educationChecklist?.length ? dischargedPatient.educationChecklist.map((item) => <li key={item}>{item.replaceAll('_', ' ')}</li>) : <li>-</li>}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1 mb-3 bg-slate-100 p-2 uppercase tracking-wider text-xs print:bg-slate-200 print:border-black">Tanda Bahaya (Segera Datang ke IGD/Puskesmas Jika Terjadi)</h3>
            <ul className="list-disc pl-8 font-bold text-slate-800">
              {dischargedPatient.warningSigns.map((s, i) => <li key={i}>{s}</li>)}
              {dischargedPatient.warningSigns.length === 0 && <li className="text-slate-500 font-normal">Tidak ada keluhan tanda bahaya spesifik yang dicatat.</li>}
            </ul>
          </div>

          <div className="flex justify-end pt-8 mt-12">
            <div className="text-center">
              <p className="mb-20">Subang, {new Date(dischargedPatient.lastUpdate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="font-bold underline">{printHeader.officerName}</p>
              <p className="text-slate-500 text-xs mt-1">{printHeader.roleLabel} • Ext {printHeader.extension}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}