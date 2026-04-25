import React from 'react';
import { getPatientLaceSummary } from '../helpers';

export default function RsDischargeListSection({
  rsListQuery,
  setRsListQuery,
  rsListRiskFilter,
  setRsListRiskFilter,
  rsFilteredPatients,
  getRsWorkflowStatus,
  workflowStatusOptions,
  handleWorkflowStatusChange,
  handleWorkflowNoteChange,
  workflowSaveState,
  setDischargedPatient,
  setRsSubmenu,
  onCreateDischargeFromPatient,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Daftar Pasien / Discharge</p>
          <h3 className="text-xl font-black text-slate-900 mt-1">Arsip resume pulang pasien</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 lg:w-[480px]">
          <input value={rsListQuery} onChange={(event) => setRsListQuery(event.target.value)} placeholder="Cari nama, NIK, diagnosis, fasilitas" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500" />
          <select value={rsListRiskFilter} onChange={(event) => setRsListRiskFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500">
            <option value="ALL">Semua risiko</option>
            <option value="TINGGI">Risiko tinggi</option>
            <option value="SEDANG">Risiko sedang</option>
            <option value="RENDAH">Risiko rendah</option>
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-100/70 text-slate-700 border-b border-slate-200">
            <tr>
              <th className="p-4 font-semibold">Pasien</th>
              <th className="p-4 font-semibold">Diagnosis & Risiko</th>
              <th className="p-4 font-semibold">Rawat Inap</th>
              <th className="p-4 font-semibold">Follow-Up</th>
              <th className="p-4 font-semibold text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rsFilteredPatients.map((patient) => (
              <tr key={patient.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-4 align-top">
                  <div className="max-w-[16rem] space-y-1 break-words whitespace-normal">
                    <p className="font-black leading-tight text-slate-900">{patient.name}</p>
                    <p className="text-xs text-slate-500">NIK: {patient.nik}</p>
                    <p className="text-xs leading-relaxed text-slate-500">Domisili: {patient.addressDistrict || '-'} • {patient.addressVillage || '-'}</p>
                    <p className="text-xs text-slate-500">No. HP: {patient.phone}</p>
                  </div>
                </td>
                <td className="p-4 align-top">
                  <div className="max-w-[18rem] break-words whitespace-normal">
                    <p className="font-medium leading-relaxed text-slate-800">{patient.diagnosis}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${patient.risk === 'TINGGI' ? 'bg-red-100 text-red-700' : patient.risk === 'SEDANG' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>Risiko {patient.risk}</span>
                    <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-700 text-[10px] font-bold">{getPatientLaceSummary(patient)}</span>
                  </div>
                </td>
                <td className="p-4 align-top text-xs text-slate-500">
                  <p>MRS: <span className="font-semibold text-slate-700">{patient.mrsDate}</span></p>
                  <p className="mt-1">KRS: <span className="font-semibold text-slate-700">{patient.krsDate}</span></p>
                  <p className="mt-1">LOS: <span className="font-semibold text-slate-700">{patient.los} hari</span></p>
                </td>
                <td className="p-4 align-top text-xs text-slate-500">
                  <div className="max-w-[18rem] break-words whitespace-normal leading-relaxed">
                    <p>{patient.followUpFacility || 'Belum diisi'}</p>
                    <p className="mt-1">Kontrol: <span className="font-semibold text-slate-700">{patient.appointmentDate || '-'} {patient.appointmentTime || ''}</span></p>
                    <p className="mt-1">Pendamping: <span className="font-semibold text-slate-700">{patient.caregiverName || '-'}</span></p>
                  </div>
                  {patient.followUpOverrideReason && <p className="mt-1 text-[10px] text-amber-700">Override: {patient.followUpOverrideReason}</p>}
                  <div className="mt-2 space-y-2">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${getRsWorkflowStatus(patient).tone}`}>{getRsWorkflowStatus(patient).label}</span>
                    <p className="text-[10px] text-slate-400">{getRsWorkflowStatus(patient).note}</p>
                    <select
                      value={patient.workflowStatus || ''}
                      onChange={(event) => handleWorkflowStatusChange(patient, event.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] outline-none focus:border-blue-500"
                    >
                      <option value="">Pilih status manual</option>
                      {workflowStatusOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <textarea
                      defaultValue={patient.workflowNote || ''}
                      onBlur={(event) => handleWorkflowNoteChange(patient, event.target.value)}
                      placeholder="Catatan singkat workflow"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] outline-none focus:border-blue-500 min-h-[68px]"
                    />
                    {workflowSaveState[patient.id]?.message && (
                      <p className={`text-[10px] ${workflowSaveState[patient.id]?.message.toLowerCase().includes('gagal') ? 'text-red-500' : 'text-emerald-600'}`}>{workflowSaveState[patient.id].message}</p>
                    )}
                  </div>
                </td>
                <td className="p-4 align-top text-center">
                  <div className="flex flex-col items-center gap-2">
                    <button type="button" onClick={() => setDischargedPatient(patient)} className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-colors">
                      Lihat Resume
                    </button>
                    <button type="button" onClick={() => (onCreateDischargeFromPatient ? onCreateDischargeFromPatient(patient) : setRsSubmenu('form'))} className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-colors">
                      Buat Discharge Baru
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rsFilteredPatients.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-slate-500">Tidak ada pasien discharge yang cocok dengan filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}