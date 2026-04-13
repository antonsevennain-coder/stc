import React from 'react';
import { subangPuskesmasInstitutionOptions } from '../constants';

export default function PuskesmasSettingsSection({
  currentUser,
  profileSettings,
  setProfileSettings,
  handleProfileSettingsSubmit,
  settingsSavedMessage,
  isSavingProfile,
  setPuskesmasSubmenu,
}) {
  const isUnitAdmin = currentUser?.profileSettings?.isUnitAdmin === true;

  return (
    <div className="grid xl:grid-cols-[360px_minmax(0,1fr)] gap-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Pengaturan Profil</p>
        <h3 className="text-xl font-black text-slate-900 mt-2">Profil operasional Puskesmas</h3>
        <p className="text-sm text-slate-500 mt-2">Pengaturan ini dipakai untuk laporan, header cetak, dan default pemantauan tim Puskesmas.</p>

        <div className="mt-6 rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-5">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-teal-700">Kartu Profil Aktif</p>
          <h4 className="mt-2 text-lg font-black text-slate-900">{profileSettings.unitName || currentUser?.profileSettings?.unitName || 'Institusi Puskesmas belum diatur'}</h4>
          <p className="mt-1 text-sm font-semibold text-teal-700">{profileSettings.roleLabel || currentUser?.profileSettings?.roleLabel || currentUser?.role || 'Petugas Puskesmas'}</p>
          <p className="mt-1 text-sm text-slate-600">{profileSettings.displayName || currentUser?.displayName || currentUser?.username || '-'}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">Institusi: {profileSettings.unitName || currentUser?.profileSettings?.unitName || '-'}</span>
            <span className="rounded-full bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">Hotline: {profileSettings.extension || currentUser?.profileSettings?.extension || '-'}</span>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-sm">
          <p><span className="font-semibold text-slate-600">Pengguna aktif:</span> {currentUser?.displayName || currentUser?.username || '-'}</p>
          <p><span className="font-semibold text-slate-600">Jabatan:</span> {profileSettings.roleLabel || currentUser?.profileSettings?.roleLabel || currentUser?.role || '-'}</p>
          <p><span className="font-semibold text-slate-600">Institusi / Unit:</span> {profileSettings.unitName || currentUser?.profileSettings?.unitName || '-'}</p>
          <p><span className="font-semibold text-slate-600">Ext / Hotline:</span> {profileSettings.extension || currentUser?.profileSettings?.extension || '-'}</p>
          <p><span className="font-semibold text-slate-600">Default outreach:</span> {profileSettings.defaultOutreachType}</p>
        </div>
      </div>

      <form onSubmit={handleProfileSettingsSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nama Tampilan Petugas</label>
            <input value={profileSettings.displayName} onChange={(event) => setProfileSettings((prev) => ({ ...prev, displayName: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-teal-500 focus:bg-white" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Label Role</label>
            <input value={profileSettings.roleLabel} onChange={(event) => setProfileSettings((prev) => ({ ...prev, roleLabel: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-teal-500 focus:bg-white" />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Institusi Puskesmas</label>
            <select value={profileSettings.unitName} onChange={(event) => setProfileSettings((prev) => ({ ...prev, unitName: event.target.value }))} className={`w-full rounded-xl border border-slate-200 px-4 py-3 outline-none ${isUnitAdmin ? 'bg-slate-100 text-slate-500' : 'bg-slate-50 focus:border-teal-500 focus:bg-white'}`} disabled={isUnitAdmin}>
              <option value="">Pilih Puskesmas</option>
              {subangPuskesmasInstitutionOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Ext / Hotline</label>
            <input value={profileSettings.extension} onChange={(event) => setProfileSettings((prev) => ({ ...prev, extension: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-teal-500 focus:bg-white" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Default Jenis Tindak Lanjut</label>
          <select value={profileSettings.defaultOutreachType} onChange={(event) => setProfileSettings((prev) => ({ ...prev, defaultOutreachType: event.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-teal-500 focus:bg-white">
            <option>Telemonitoring</option>
            <option>Review Obat</option>
            <option>Koordinasi Keluarga</option>
            <option>Kunjungan rumah terjadwal</option>
          </select>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <label className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3 cursor-pointer bg-slate-50">
            <input type="checkbox" checked={profileSettings.autoPrintReport} onChange={(event) => setProfileSettings((prev) => ({ ...prev, autoPrintReport: event.target.checked }))} className="mt-1 rounded border-slate-300 text-teal-600" />
            <div>
              <p className="font-bold text-slate-900">Prioritaskan cetak laporan</p>
              <p className="text-sm text-slate-500 mt-1">Simpan preferensi cetak untuk briefing operasional harian.</p>
            </div>
          </label>
          <label className="rounded-2xl border border-slate-200 p-4 flex items-start gap-3 cursor-pointer bg-slate-50">
            <input type="checkbox" checked={profileSettings.prioritizeUrgentQueue} onChange={(event) => setProfileSettings((prev) => ({ ...prev, prioritizeUrgentQueue: event.target.checked }))} className="mt-1 rounded border-slate-300 text-teal-600" />
            <div>
              <p className="font-bold text-slate-900">Sorot pasien urgent</p>
              <p className="text-sm text-slate-500 mt-1">Simpan preferensi untuk tetap menempatkan kasus urgent sebagai fokus utama.</p>
            </div>
          </label>
        </div>

        {settingsSavedMessage && <div className={`rounded-2xl border px-4 py-3 text-sm ${settingsSavedMessage.toLowerCase().includes('gagal') ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{settingsSavedMessage}</div>}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => setPuskesmasSubmenu('dashboard')} className="rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-3 transition-colors">Kembali ke Dasbor</button>
          <button type="submit" disabled={isSavingProfile} className="rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-bold px-5 py-3 transition-colors">{isSavingProfile ? 'Menyimpan...' : 'Simpan Preferensi'}</button>
        </div>
      </form>
    </div>
  );
}