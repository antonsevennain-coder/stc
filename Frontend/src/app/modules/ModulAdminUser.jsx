import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckSquare, ClipboardList, Download, Plus, RefreshCw, Trash2, Upload, User } from 'lucide-react';
import { buildUserCsvTemplate, parseUserCsv } from './adminCsv';
import { subangHospitalInstitutionOptions, subangPuskesmasInstitutionOptions } from '../constants';

function isClinicalRole(role) {
  return role === 'rs' || role === 'puskesmas';
}

function isInstitutionScopedRole(role) {
  return role === 'rs' || role === 'puskesmas' || role === 'kader';
}

function isGlobalAdmin(role) {
  return role === 'superadmin' || role === 'admin';
}

function getInstitutionLabel(role) {
  if (role === 'rs') {
    return 'Institusi RS';
  }

  return 'Institusi Puskesmas';
}

function getRoleLabelPlaceholder(role) {
  return role === 'rs' ? 'Dokter RS / Perawat RS / Case Manager' : 'Dokter Puskesmas / Perawat Puskesmas';
}

function getInstitutionOptions(role) {
  if (role === 'rs') {
    return subangHospitalInstitutionOptions;
  }

  if (role === 'puskesmas' || role === 'kader') {
    return subangPuskesmasInstitutionOptions;
  }

  return [];
}

function formatDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ModulAdminUser({ users, patients, auditLogs, currentUser, canAccessAuditLogs, isLoading, isAuditLogsLoading, errorMessage, userFilters, userMeta, auditLogFilters, auditLogMeta, onRefresh, onUserFiltersChange, onAuditLogFiltersChange, onCreateUser, onImportUsers, onUpdateUser, onDeleteUser, onUpdateOwnProfile }) {
  const USER_PAGE_SIZE_OPTIONS = [5, 10, 20];
  const AUDIT_ACTION_OPTIONS = [
    { value: '', label: 'Semua aksi' },
    { value: 'auth', label: 'auth.*' },
    { value: 'user', label: 'user.*' },
    { value: 'patient', label: 'patient.*' },
    { value: 'workflow', label: 'workflow.*' },
  ];
  const AUDIT_STATUS_OPTIONS = [
    { value: '', label: 'Semua status' },
    { value: 'SUCCESS', label: 'SUCCESS' },
    { value: 'FAILED', label: 'FAILED' },
  ];
  const today = new Date();
  const todayValue = formatDateInputValue(today);
  const last7Days = new Date(today);
  last7Days.setDate(today.getDate() - 6);
  const last30Days = new Date(today);
  last30Days.setDate(today.getDate() - 29);
  const auditPresetConfigs = [
    { label: 'Hari Ini', dateFrom: todayValue, dateTo: todayValue },
    { label: '7 Hari Terakhir', dateFrom: formatDateInputValue(last7Days), dateTo: todayValue },
    { label: '30 Hari Terakhir', dateFrom: formatDateInputValue(last30Days), dateTo: todayValue },
  ];
  const isUnitAdmin = isClinicalRole(currentUser?.role) && currentUser?.profileSettings?.isUnitAdmin === true;
  const unitRole = isUnitAdmin ? currentUser.role : 'rs';
  const unitName = currentUser?.profileSettings?.unitName || '';
  const csvInputRef = useRef(null);
  const initialForm = {
    username: '',
    displayName: '',
    password: '',
    role: unitRole,
    roleLabel: '',
    unitName: isUnitAdmin ? unitName : '',
    patientId: '',
    mustChangePassword: true,
    isActive: true,
    isUnitAdmin: false,
  };
  const [form, setForm] = useState(initialForm);
  const [editingUserId, setEditingUserId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: currentUser?.displayName || '',
    roleLabel: currentUser?.profileSettings?.roleLabel || '',
    unitName: currentUser?.profileSettings?.unitName || '',
    extension: currentUser?.profileSettings?.extension || '',
  });
  const [isSavingOwnProfile, setIsSavingOwnProfile] = useState(false);
  const [profileSavedMessage, setProfileSavedMessage] = useState('');
  const [deleteDialogUser, setDeleteDialogUser] = useState(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [csvImportRows, setCsvImportRows] = useState([]);
  const [csvImportFileName, setCsvImportFileName] = useState('');
  const [csvImportFeedback, setCsvImportFeedback] = useState(null);
  const [isImportingCsv, setIsImportingCsv] = useState(false);

  useEffect(() => {
    setProfileForm({
      displayName: currentUser?.displayName || '',
      roleLabel: currentUser?.profileSettings?.roleLabel || '',
      unitName: currentUser?.profileSettings?.unitName || '',
      extension: currentUser?.profileSettings?.extension || '',
    });

    if (!editingUserId) {
      setForm(initialForm);
    }
  }, [currentUser]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        username: form.username,
        displayName: form.displayName,
        role: form.role,
        patientId: form.role === 'pasien' && form.patientId ? Number(form.patientId) : null,
        profileSettings: isInstitutionScopedRole(form.role)
          ? {
              ...(isClinicalRole(form.role) ? { roleLabel: form.roleLabel } : {}),
              unitName: isUnitAdmin ? unitName : form.unitName,
              isUnitAdmin: form.isUnitAdmin,
            }
          : undefined,
        mustChangePassword: form.mustChangePassword,
        isActive: form.isActive,
      };

      if (editingUserId) {
        if (form.password) {
          payload.password = form.password;
        }

        await onUpdateUser(editingUserId, payload);
      } else {
        await onCreateUser({
          ...payload,
          password: form.password,
        });
      }

      setForm(initialForm);
      setEditingUserId(null);
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (user) => {
    setEditingUserId(user.id);
    setForm({
      username: user.username,
      displayName: user.displayName,
      password: '',
      role: user.role,
      roleLabel: user.profileSettings?.roleLabel || '',
      unitName: user.profileSettings?.unitName || '',
      patientId: user.patientId ? String(user.patientId) : '',
      mustChangePassword: user.mustChangePassword,
      isActive: user.isActive,
      isUnitAdmin: user.profileSettings?.isUnitAdmin === true,
    });
  };

  const handleDelete = (user) => {
    setDeleteDialogUser(user);
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialogUser) {
      return;
    }

    setIsDeletingUser(true);

    try {
      await onDeleteUser(deleteDialogUser.id);
      setDeleteDialogUser(null);
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleOwnProfileSubmit = async (event) => {
    event.preventDefault();
    setIsSavingOwnProfile(true);
    setProfileSavedMessage('');

    try {
      await onUpdateOwnProfile({
        displayName: profileForm.displayName,
        profileSettings: {
          roleLabel: profileForm.roleLabel,
          unitName: profileForm.unitName,
          extension: profileForm.extension,
        },
      });
      setProfileSavedMessage('Profil institusi admin berhasil diperbarui.');
    } catch (error) {
      setProfileSavedMessage(error.message || 'Gagal menyimpan profil institusi admin.');
    } finally {
      setIsSavingOwnProfile(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csvTemplate = buildUserCsvTemplate({
      isUnitAdmin,
      unitRole,
      unitName,
    });
    const blob = new Blob([csvTemplate], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = isUnitAdmin ? `template-akun-${unitRole}.csv` : 'template-akun-stc.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
  };

  const handleCsvFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const parsedRows = parseUserCsv(text);
      setCsvImportRows(parsedRows);
      setCsvImportFileName(file.name);
      setCsvImportFeedback({
        tone: 'info',
        title: 'File CSV siap diimpor',
        message: `${parsedRows.length} baris akun terdeteksi dari ${file.name}.`,
      });
    } catch (error) {
      setCsvImportRows([]);
      setCsvImportFileName(file.name);
      setCsvImportFeedback({
        tone: 'error',
        title: 'File CSV tidak valid',
        message: error.message || 'CSV tidak dapat diproses.',
      });
    } finally {
      event.target.value = '';
    }
  };

  const handleImportCsv = async () => {
    if (!csvImportRows.length) {
      setCsvImportFeedback({
        tone: 'error',
        title: 'Belum ada file CSV siap impor',
        message: 'Unggah file CSV akun terlebih dahulu.',
      });
      return;
    }

    setIsImportingCsv(true);

    try {
      const result = await onImportUsers({
        rows: csvImportRows.map(({ csvRowNumber, ...row }) => row),
      });
      setCsvImportFeedback({
        tone: result.failureCount > 0 ? 'warning' : 'success',
        title: result.failureCount > 0 ? 'Impor CSV selesai dengan catatan' : 'Impor CSV berhasil',
        message: `${result.successCount} akun berhasil dibuat${result.failureCount > 0 ? `, ${result.failureCount} baris gagal.` : '.'}`,
        failedRows: result.failedRows || [],
      });
      if (result.successCount > 0) {
        setCsvImportRows([]);
        setCsvImportFileName('');
      }
    } catch (error) {
      setCsvImportFeedback({
        tone: 'error',
        title: 'Impor CSV gagal',
        message: error.message || 'Terjadi kesalahan saat mengimpor akun dari CSV.',
      });
    } finally {
      setIsImportingCsv(false);
    }
  };

  const roleFilterOptions = isUnitAdmin
    ? [
        { value: '', label: `Semua akun ${currentUser?.role?.toUpperCase() || 'unit'}` },
        { value: currentUser?.role || unitRole, label: currentUser?.role === 'rs' ? 'RS' : 'Puskesmas' },
      ]
    : [
        { value: '', label: 'Semua role' },
        { value: 'superadmin', label: 'Superadmin' },
        { value: 'admin', label: 'Admin' },
        { value: 'rs', label: 'RS' },
        { value: 'puskesmas', label: 'Puskesmas' },
        { value: 'kader', label: 'Kader' },
        { value: 'pasien', label: 'Pasien' },
      ];
  const userListStart = userMeta.total === 0 ? 0 : ((userMeta.page - 1) * userMeta.pageSize) + 1;
  const userListEnd = userMeta.total === 0 ? 0 : Math.min(userMeta.page * userMeta.pageSize, userMeta.total);
  const hasActiveUserFilters = Boolean(userFilters.search.trim() || userFilters.role);
  const auditLogListStart = auditLogMeta.total === 0 ? 0 : ((auditLogMeta.page - 1) * auditLogMeta.pageSize) + 1;
  const auditLogListEnd = auditLogMeta.total === 0 ? 0 : Math.min(auditLogMeta.page * auditLogMeta.pageSize, auditLogMeta.total);
  const hasActiveAuditFilters = Boolean(auditLogFilters.search.trim() || auditLogFilters.status || auditLogFilters.actionPrefix || auditLogFilters.dateFrom || auditLogFilters.dateTo);

  return (
    <div className="space-y-6 animate-fadeIn">
      {deleteDialogUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm" onClick={() => !isDeletingUser && setDeleteDialogUser(null)}>
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="border-b border-slate-200 px-6 py-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-red-600">Konfirmasi Hapus</p>
                  <h3 className="mt-1 text-xl font-black text-slate-900">Hapus pengguna dari sistem?</h3>
                  <p className="mt-2 text-sm text-slate-500">Aksi ini akan menghapus akun berikut secara permanen dari daftar pengguna.</p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="font-black text-slate-900">{deleteDialogUser.displayName}</p>
                <p className="mt-1 text-sm text-slate-500">@{deleteDialogUser.username}</p>
                <p className="mt-2 text-xs text-slate-500">Role: <span className="font-bold text-slate-700">{deleteDialogUser.role}</span></p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteDialogUser(null)}
                disabled={isDeletingUser}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeletingUser}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                <Trash2 className="h-4 w-4" /> {isDeletingUser ? 'Menghapus...' : 'Ya, Hapus Pengguna'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <form onSubmit={handleOwnProfileSubmit} className="grid gap-4 bg-slate-50 px-6 py-5 md:grid-cols-2 xl:grid-cols-[1.1fr_1fr_1fr_auto] xl:items-end">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Nama Tampil</label>
            <input
              type="text"
              value={profileForm.displayName}
              onChange={(event) => setProfileForm((prev) => ({ ...prev, displayName: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-slate-500"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Jabatan</label>
            <input
              type="text"
              value={profileForm.roleLabel}
              onChange={(event) => setProfileForm((prev) => ({ ...prev, roleLabel: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-slate-500"
              placeholder="Admin Sistem STC / Superadmin STC"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Institusi / Unit</label>
            <input
              type="text"
              value={profileForm.unitName}
              onChange={(event) => setProfileForm((prev) => ({ ...prev, unitName: event.target.value }))}
              className={`w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ${isUnitAdmin ? 'bg-slate-100 text-slate-500' : 'bg-white focus:border-slate-500'}`}
              placeholder="Command Center STC / Pusat Operasional STC"
              required
              readOnly={isUnitAdmin}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Hotline / Ext</label>
            <input
              type="text"
              value={profileForm.extension}
              onChange={(event) => setProfileForm((prev) => ({ ...prev, extension: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-slate-500"
              placeholder="4300"
              required
            />
          </div>
          <div className="md:col-span-2 xl:col-span-4 flex flex-wrap items-center justify-between gap-3">
            {profileSavedMessage ? (
              <div className={`rounded-2xl border px-4 py-3 text-sm ${profileSavedMessage.toLowerCase().includes('gagal') ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                {profileSavedMessage}
              </div>
            ) : <div />}
            <button type="submit" disabled={isSavingOwnProfile} className="rounded-2xl bg-slate-900 px-5 py-3 font-bold text-white transition-colors hover:bg-slate-800 disabled:bg-slate-400">
              {isSavingOwnProfile ? 'Menyimpan Profil...' : 'Simpan Profil Institusi'}
            </button>
          </div>
        </form>
      </div>

      <div className="grid xl:grid-cols-[0.95fr_1.05fr] gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-300 font-bold">Panel Admin</p>
            <h2 className="text-2xl font-black mt-2">{isUnitAdmin ? 'Kelola akun unit layanan' : 'Kelola akun pengguna STC'}</h2>
            <p className="text-sm text-slate-300 mt-2">{isUnitAdmin ? `Anda hanya dapat membuat dan mengelola akun ${currentUser.role.toUpperCase()} di ${unitName}.` : 'Buat akun baru, atur role per modul, tautkan akun pasien, dan aktif/nonaktifkan akses operator.'}</p>
          </div>

          <div className="border-b border-slate-200 bg-slate-50 px-6 py-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Impor Massal</p>
                <h3 className="mt-2 text-lg font-black text-slate-900">Buat akun menggunakan CSV</h3>
                <p className="mt-1 text-sm text-slate-500">Unduh template, isi data akun, lalu unggah CSV untuk membuat banyak akun sekaligus.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={handleDownloadTemplate} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-100">
                  <Download className="h-4 w-4" /> Unduh Template CSV
                </button>
                <button type="button" onClick={() => csvInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800">
                  <Upload className="h-4 w-4" /> Pilih File CSV
                </button>
                <input ref={csvInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvFileChange} />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Kolom Wajib</p>
                <p className="mt-2 text-sm text-slate-700">username, displayName, password, role</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Akun Pasien</p>
                <p className="mt-2 text-sm text-slate-700">Isi patientNik atau patientId untuk role pasien.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Institusi</p>
                <p className="mt-2 text-sm text-slate-700">unitName harus mengikuti daftar RS/Puskesmas resmi STC.</p>
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-bold text-slate-900">{csvImportFileName || 'Belum ada file CSV dipilih'}</p>
                  <p className="mt-1 text-sm text-slate-500">{csvImportRows.length > 0 ? `${csvImportRows.length} baris siap diproses.` : 'Pilih file CSV template yang sudah diisi.'}</p>
                </div>
                <button type="button" onClick={handleImportCsv} disabled={isImportingCsv || csvImportRows.length === 0} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300">
                  <Upload className="h-4 w-4" /> {isImportingCsv ? 'Mengimpor...' : 'Impor Akun dari CSV'}
                </button>
              </div>

              {csvImportFeedback ? (
                <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${csvImportFeedback.tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : csvImportFeedback.tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : csvImportFeedback.tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-blue-200 bg-blue-50 text-blue-700'}`}>
                  <p className="font-bold">{csvImportFeedback.title}</p>
                  <p className="mt-1">{csvImportFeedback.message}</p>
                  {csvImportFeedback.failedRows?.length > 0 ? (
                    <div className="mt-3 space-y-2">
                      {csvImportFeedback.failedRows.slice(0, 6).map((row) => (
                        <p key={`${row.rowNumber}-${row.username || row.displayName || 'row'}`} className="text-xs">
                          Baris {row.rowNumber}: {row.username || row.displayName || '-'} - {row.message}
                        </p>
                      ))}
                      {csvImportFeedback.failedRows.length > 6 ? <p className="text-xs font-semibold">Masih ada {csvImportFeedback.failedRows.length - 6} baris gagal lainnya.</p> : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {isUnitAdmin && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              Admin unit hanya bisa mengelola akun {currentUser.role === 'rs' ? 'RS' : 'Puskesmas'} dalam institusi yang sama. Field unit dikunci mengikuti profil admin yang sedang login.
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nama pengguna</label>
              <input
                type="text"
                value={form.username}
                onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500 focus:bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nama Tampil</label>
              <input
                type="text"
                value={form.displayName}
                onChange={(event) => setForm((prev) => ({ ...prev, displayName: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500 focus:bg-white"
                required
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password {editingUserId ? '(opsional untuk reset)' : ''}</label>
              <input
                type="password"
                value={form.password}
                onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500 focus:bg-white"
                required={!editingUserId}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Peran Modul</label>
              <select
                value={form.role}
                onChange={(event) => setForm((prev) => ({
                  ...prev,
                  role: event.target.value,
                  patientId: event.target.value === 'pasien' ? prev.patientId : '',
                  unitName: isUnitAdmin && isClinicalRole(event.target.value) ? unitName : prev.unitName,
                  isUnitAdmin: isClinicalRole(event.target.value) ? prev.isUnitAdmin : false,
                }))}
                className={`w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ${isUnitAdmin ? 'bg-slate-100 text-slate-500' : 'bg-slate-50 focus:border-slate-500 focus:bg-white'}`}
                disabled={isUnitAdmin}
              >
                {isUnitAdmin ? (
                  <option value={unitRole}>{unitRole === 'rs' ? 'RS' : 'Puskesmas'}</option>
                ) : (
                  <>
                    <option value="superadmin">Superadmin</option>
                    <option value="admin">Admin</option>
                    <option value="rs">RS</option>
                    <option value="puskesmas">Puskesmas</option>
                    <option value="kader">Kader</option>
                    <option value="pasien">Pasien</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {isClinicalRole(form.role) && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Jabatan Klinis</label>
                <input
                  type="text"
                  value={form.roleLabel}
                  onChange={(event) => setForm((prev) => ({ ...prev, roleLabel: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500 focus:bg-white"
                  placeholder={getRoleLabelPlaceholder(form.role)}
                  required
                />
              </div>
            </div>
          )}

          {isInstitutionScopedRole(form.role) && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{getInstitutionLabel(form.role)}</label>
                {form.role === 'kader' && !isUnitAdmin ? (
                  <select
                    value={form.unitName}
                    onChange={(event) => setForm((prev) => ({ ...prev, unitName: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500 focus:bg-white"
                    required
                  >
                    <option value="">Pilih Puskesmas</option>
                    {getInstitutionOptions(form.role).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={isUnitAdmin ? unitName : form.unitName}
                    onChange={(event) => setForm((prev) => ({ ...prev, unitName: event.target.value }))}
                    className={`w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ${isUnitAdmin ? 'bg-slate-100 text-slate-500' : 'bg-slate-50 focus:border-slate-500 focus:bg-white'}`}
                    required
                    disabled={isUnitAdmin}
                  >
                    <option value="">{form.role === 'rs' ? 'Pilih Rumah Sakit' : 'Pilih Puskesmas'}</option>
                    {getInstitutionOptions(form.role).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                )}
                {form.role === 'kader' && !isUnitAdmin && (
                  <p className="mt-2 text-xs text-slate-500">Daftar Puskesmas dibuat terstandar agar akun kader tidak salah unit dan tidak masuk ke assignment lintas fasilitas.</p>
                )}
              </div>
            </div>
          )}

          {isClinicalRole(form.role) && (
            <label className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-900">
              <input
                type="checkbox"
                checked={form.isUnitAdmin}
                onChange={(event) => setForm((prev) => ({ ...prev, isUnitAdmin: event.target.checked }))}
                className="rounded border-blue-300 text-blue-700"
              />
              Akun ini berperan sebagai admin {form.role === 'rs' ? 'RS' : 'Puskesmas'} untuk mengelola akun satu unit
            </label>
          )}

          {form.role === 'pasien' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Tautkan ke Data Pasien</label>
              <select
                value={form.patientId}
                onChange={(event) => setForm((prev) => ({ ...prev, patientId: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-slate-500 focus:bg-white"
                required
              >
                <option value="">Pilih pasien</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name} - {patient.nik}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500">Akun dengan role pasien hanya dapat melihat dasbor dan input milik pasien yang ditautkan di sini.</p>
            </div>
          )}

          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
              className="rounded border-slate-300 text-slate-900"
            />
            Akun aktif dan dapat login
          </label>

          <label className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
            <input
              type="checkbox"
              checked={form.mustChangePassword}
              onChange={(event) => setForm((prev) => ({ ...prev, mustChangePassword: event.target.checked }))}
              className="rounded border-amber-300 text-amber-700"
            />
            Wajib ganti password pada login berikutnya
          </label>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold px-5 py-3 transition-colors">
              {editingUserId ? <CheckSquare className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {isSubmitting ? 'Menyimpan...' : editingUserId ? 'Simpan Perubahan' : 'Buat Pengguna'}
            </button>
            {editingUserId && (
              <button type="button" onClick={() => { setEditingUserId(null); setForm(initialForm); }} className="rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-3 transition-colors">
                Batal Ubah
              </button>
            )}
          </div>
            </form>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-slate-900 text-xl">Daftar Pengguna</h3>
                <p className="text-sm text-slate-500">Peran menentukan modul yang bisa diakses setiap akun.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-[220px] flex-1">
                  <input
                    type="search"
                    value={userFilters.search}
                    onChange={(event) => onUserFiltersChange((current) => ({ ...current, search: event.target.value, page: 1 }))}
                    placeholder="Cari nama, username, role, unit..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-slate-500 focus:bg-white"
                  />
                </div>
                <select
                  value={userFilters.role}
                  onChange={(event) => onUserFiltersChange((current) => ({ ...current, role: event.target.value, page: 1 }))}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-slate-500"
                >
                  {roleFilterOptions.map((option) => (
                    <option key={option.value || 'all'} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button onClick={onRefresh} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                  <RefreshCw className="w-4 h-4" /> Muat Ulang
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
              <p>
                Menampilkan {userListStart}-{userListEnd} dari {userMeta.total} pengguna
                {hasActiveUserFilters ? ' sesuai filter aktif' : ''}.
              </p>
              <label className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Per halaman</span>
                <select
                  value={userFilters.pageSize}
                  onChange={(event) => onUserFiltersChange((current) => ({ ...current, pageSize: Number(event.target.value), page: 1 }))}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                >
                  {USER_PAGE_SIZE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
            </div>

            {errorMessage && (
              <div className="mx-6 mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {isLoading ? (
              <div className="p-10 text-center text-slate-500">
                <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-3 text-slate-400" />
                Memuat data pengguna...
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {users.length === 0 && (
                  <div className="px-6 py-10 text-center text-slate-500">{hasActiveUserFilters ? 'Tidak ada pengguna yang cocok dengan filter yang dipilih.' : 'Belum ada pengguna yang sesuai dengan scope akun admin ini.'}</div>
                )}
                {users.map((user) => (
                  <div key={user.id} className="px-6 py-4 flex flex-col lg:flex-row lg:items-center gap-4 hover:bg-slate-50/70 transition-colors">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${user.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{user.displayName}</p>
                    <p className="text-sm text-slate-500 truncate">@{user.username}</p>
                    {(user.profileSettings?.roleLabel || user.profileSettings?.unitName) && (
                      <p className="text-xs text-slate-500 truncate mt-1">{[user.profileSettings?.roleLabel, user.profileSettings?.unitName].filter(Boolean).join(' • ')}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <span className="text-xs font-bold uppercase tracking-wider rounded-full bg-slate-100 text-slate-700 px-3 py-1">{user.role}</span>
                  {user.patientName && (
                    <span className="text-xs font-bold rounded-full bg-indigo-50 text-indigo-700 px-3 py-1">{user.patientName}</span>
                  )}
                  {user.profileSettings?.isUnitAdmin && (
                    <span className="text-xs font-bold rounded-full bg-blue-50 text-blue-700 px-3 py-1">Admin Unit</span>
                  )}
                  {user.mustChangePassword && (
                    <span className="text-xs font-bold rounded-full bg-amber-50 text-amber-700 px-3 py-1">Harus Ganti Password</span>
                  )}
                  <span className={`text-xs font-bold rounded-full px-3 py-1 ${user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {user.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                  {currentUser?.id === user.id && (
                    <span className="text-xs font-bold rounded-full px-3 py-1 bg-blue-50 text-blue-700">Akun Anda</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <button onClick={() => handleEdit(user)} className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold px-4 py-2 transition-colors">
                    Ubah
                  </button>
                  <button
                    onClick={() => handleDelete(user)}
                    disabled={currentUser?.id === user.id}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-50 hover:bg-red-100 disabled:opacity-50 disabled:hover:bg-red-50 text-red-700 text-sm font-bold px-4 py-2 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" /> Hapus
                  </button>
                </div>
                </div>
              ))}

              {userMeta.total > 0 && (
                <div className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-center md:justify-between">
                  <p className="text-sm text-slate-500">
                    Halaman {userMeta.page} dari {userMeta.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUserFiltersChange((current) => ({ ...current, page: Math.max(1, current.page - 1) }))}
                      disabled={!userMeta.hasPreviousPage}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      onClick={() => onUserFiltersChange((current) => ({ ...current, page: Math.min(userMeta.totalPages, current.page + 1) }))}
                      disabled={!userMeta.hasNextPage}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {canAccessAuditLogs && (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-xl">Log Audit</h3>
              <p className="text-sm text-slate-500">Mencatat login, refresh token, logout, dan perubahan akun admin terbaru.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={auditLogFilters.actionPrefix}
              onChange={(event) => onAuditLogFiltersChange((current) => ({ ...current, actionPrefix: event.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-slate-500"
            >
              {AUDIT_ACTION_OPTIONS.map((option) => (
                <option key={option.value || 'all-audit'} value={option.value}>{option.label}</option>
              ))}
            </select>
            <select
              value={auditLogFilters.status}
              onChange={(event) => onAuditLogFiltersChange((current) => ({ ...current, status: event.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-slate-500"
            >
              {AUDIT_STATUS_OPTIONS.map((option) => (
                <option key={option.value || 'all-status'} value={option.value}>{option.label}</option>
              ))}
            </select>
            <input
              type="search"
              value={auditLogFilters.search}
              onChange={(event) => onAuditLogFiltersChange((current) => ({ ...current, search: event.target.value, page: 1 }))}
              placeholder="Cari detail, aktor, entitas, status..."
              className="min-w-[220px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
            />
            <input
              type="date"
              value={auditLogFilters.dateFrom}
              onChange={(event) => onAuditLogFiltersChange((current) => ({ ...current, dateFrom: event.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
              aria-label="Tanggal mulai audit"
            />
            <input
              type="date"
              value={auditLogFilters.dateTo}
              onChange={(event) => onAuditLogFiltersChange((current) => ({ ...current, dateTo: event.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
              aria-label="Tanggal akhir audit"
            />
            <div className="flex flex-wrap items-center gap-2">
              {auditPresetConfigs.map((preset) => {
                const isActive = auditLogFilters.dateFrom === preset.dateFrom && auditLogFilters.dateTo === preset.dateTo;

                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onAuditLogFiltersChange((current) => ({
                      ...current,
                      dateFrom: preset.dateFrom,
                      dateTo: preset.dateTo,
                      page: 1,
                    }))}
                    className={`rounded-xl px-3 py-2 text-sm font-bold transition-colors ${isActive ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Per halaman</span>
              <select
                value={auditLogFilters.pageSize}
                onChange={(event) => onAuditLogFiltersChange((current) => ({ ...current, pageSize: Number(event.target.value), page: 1 }))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
              >
                {USER_PAGE_SIZE_OPTIONS.map((option) => (
                  <option key={`audit-${option}`} value={option}>{option}</option>
                ))}
              </select>
            </label>
            {hasActiveAuditFilters && (
              <button
                type="button"
                onClick={() => onAuditLogFiltersChange((current) => ({ ...current, search: '', status: '', actionPrefix: '', dateFrom: '', dateTo: '', page: 1 }))}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
          <p>
            Menampilkan {auditLogListStart}-{auditLogListEnd} dari {auditLogMeta.total} log audit
            {hasActiveAuditFilters ? ' sesuai filter aktif' : ''}.
          </p>
          <p>Halaman {auditLogMeta.page} dari {auditLogMeta.totalPages}</p>
        </div>

        {isAuditLogsLoading ? (
          <div className="p-10 text-center text-slate-500">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-3 text-slate-400" />
            Memuat log audit...
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {auditLogs.map((entry) => (
                <div key={entry.id} className="px-6 py-4 flex flex-col lg:flex-row lg:items-center gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider rounded-full bg-slate-900 text-white px-3 py-1">{entry.action}</span>
                      <span className={`text-xs font-bold rounded-full px-3 py-1 ${entry.status === 'FAILED' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {entry.status}
                      </span>
                    </div>
                    <p className="mt-2 font-semibold text-slate-900">{entry.detail}</p>
                    <p className="text-sm text-slate-500 mt-1">
                      {entry.actorUsername || 'sistem'}{entry.actorRole ? ` • ${entry.actorRole}` : ''}{entry.entityType ? ` • ${entry.entityType}` : ''}{entry.entityId ? ` #${entry.entityId}` : ''}
                    </p>
                  </div>
                  <div className="text-sm text-slate-500 lg:text-right whitespace-nowrap">
                    {new Date(entry.createdAt).toLocaleString('id-ID')}
                  </div>
                </div>
              ))}
              {auditLogs.length === 0 && (
                <div className="px-6 py-10 text-center text-slate-500">Belum ada log audit untuk ditampilkan.</div>
              )}
            </div>

            {auditLogMeta.total > 0 && (
              <div className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-center md:justify-between">
                <p className="text-sm text-slate-500">Halaman {auditLogMeta.page} dari {auditLogMeta.totalPages}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAuditLogFiltersChange((current) => ({ ...current, page: Math.max(1, current.page - 1) }))}
                    disabled={!auditLogMeta.hasPreviousPage}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuditLogFiltersChange((current) => ({ ...current, page: Math.min(auditLogMeta.totalPages, current.page + 1) }))}
                    disabled={!auditLogMeta.hasNextPage}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      )}
    </div>
  );
}