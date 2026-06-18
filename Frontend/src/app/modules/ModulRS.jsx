import React, { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowRightLeft, BarChart3, Calendar, CheckSquare, ClipboardList, FileText, Printer, User, UserPlus } from 'lucide-react';
import { laceAcuteAdmissionOptions, laceComorbidityOptions, laceEmergencyVisitOptions, subangPuskesmasDirectory } from '../constants';
import { findPuskesmasByName, formatPatientAddress, getLaceAcuteAdmissionLabel, getLaceComorbidityLabel, getLaceEmergencyVisitLabel, getLaceLosRangeLabel, getLaceLosScore, getLaceRiskLabel, getPatientLaceSummary, getRecommendedPuskesmasByDistrict } from '../helpers';
import { createDefaultMedication } from '../medicationRoutes';
import useModuleNotifications from '../useModuleNotifications';
import RsClinicalSection from './RsClinicalSection';
import RsDashboardSection from './RsDashboardSection';
import RsDischargeListSection from './RsDischargeListSection';
import RsDischargeSummary from './RsDischargeSummary';
import RsDischargePlanSection from './RsDischargePlanSection';
import RsReportsSection from './RsReportsSection';
import RsReferralQueueSection from './RsReferralQueueSection';
import RsSettingsSection from './RsSettingsSection';
import RsDischargeSidebar from './RsDischargeSidebar';
import ModuleNotificationCenter from './ModuleNotificationCenter';

const REFERRAL_RESPONSE_SLA_HOURS = 2;
const NEW_REFERRAL_WINDOW_MINUTES = 30;

function normalizeValue(value) {
  return String(value || '').trim().toLowerCase();
}

function parseReferralDestination(value) {
  const [hospitalName = '', ...unitParts] = String(value || '').split(' - ');
  return {
    hospitalName: hospitalName.trim(),
    unitName: unitParts.join(' - ').trim(),
  };
}

function parseAppTimestamp(value) {
  const rawValue = String(value || '').trim();
  if (!rawValue) {
    return Number.NaN;
  }

  const directTimestamp = Date.parse(rawValue);
  if (!Number.isNaN(directTimestamp)) {
    return directTimestamp;
  }

  const normalizedValue = rawValue.replace(',', '').replace(/\./g, ':');
  const match = normalizedValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})$/);
  if (!match) {
    return Number.NaN;
  }

  const [, day, month, year, hours, minutes] = match;
  const normalizedYear = year.length === 2 ? `20${year}` : year;
  return new Date(Number(normalizedYear), Number(month) - 1, Number(day), Number(hours), Number(minutes)).getTime();
}

function formatRelativeDuration(minutes) {
  const absoluteMinutes = Math.max(0, Math.abs(minutes));
  const hours = Math.floor(absoluteMinutes / 60);
  const remainingMinutes = absoluteMinutes % 60;

  if (hours <= 0) {
    return `${remainingMinutes} menit`;
  }

  if (remainingMinutes <= 0) {
    return `${hours} jam`;
  }

  return `${hours} jam ${remainingMinutes} menit`;
}

function getReferralResponseSlaMeta(timestamp, status) {
  const trackedStatuses = new Set(['PENDING_CONFIRMATION', 'SENT']);
  if (!trackedStatuses.has(status)) {
    return {
      isTracked: false,
      priorityRank: 4,
      sortMinutes: Number.POSITIVE_INFINITY,
      label: 'Sudah direspons',
      tone: 'bg-slate-100 text-slate-600',
      helper: 'Rujukan ini sudah memiliki respons atau selesai.',
      shortLabel: 'Sudah direspons',
      elapsedLabel: '-',
      dueLabel: '-',
      isNew: false,
      isDueSoon: false,
      isOverdue: false,
    };
  }

  const createdAtMs = parseAppTimestamp(timestamp);
  if (Number.isNaN(createdAtMs)) {
    return {
      isTracked: true,
      priorityRank: 3,
      sortMinutes: Number.POSITIVE_INFINITY,
      label: `Target respons ${REFERRAL_RESPONSE_SLA_HOURS} jam`,
      tone: 'bg-slate-100 text-slate-700',
      helper: 'Waktu log tidak dapat dibaca, periksa timestamp rujukan.',
      shortLabel: 'Waktu tidak terbaca',
      elapsedLabel: '-',
      dueLabel: '-',
      isNew: false,
      isDueSoon: false,
      isOverdue: false,
    };
  }

  const now = Date.now();
  const elapsedMinutes = Math.max(0, Math.round((now - createdAtMs) / 60000));
  const slaMinutes = REFERRAL_RESPONSE_SLA_HOURS * 60;
  const remainingMinutes = slaMinutes - elapsedMinutes;
  const isOverdue = remainingMinutes < 0;
  const isDueSoon = !isOverdue && remainingMinutes <= 30;
  const isNew = elapsedMinutes <= NEW_REFERRAL_WINDOW_MINUTES;
  const dueAtMs = createdAtMs + (slaMinutes * 60000);
  const dueLabel = new Date(dueAtMs).toLocaleString('id-ID', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  if (isOverdue) {
    return {
      isTracked: true,
      priorityRank: 0,
      sortMinutes: remainingMinutes,
      label: `Terlambat ${formatRelativeDuration(remainingMinutes)}`,
      tone: 'bg-rose-100 text-rose-700',
      helper: `SLA respons ${REFERRAL_RESPONSE_SLA_HOURS} jam sudah terlewat.`,
      shortLabel: `Terlambat ${formatRelativeDuration(remainingMinutes)}`,
      elapsedLabel: formatRelativeDuration(elapsedMinutes),
      dueLabel,
      isNew,
      isDueSoon,
      isOverdue,
    };
  }

  if (isDueSoon) {
    return {
      isTracked: true,
      priorityRank: 1,
      sortMinutes: remainingMinutes,
      label: `Sisa ${formatRelativeDuration(remainingMinutes)}`,
      tone: 'bg-amber-100 text-amber-700',
      helper: `SLA respons ${REFERRAL_RESPONSE_SLA_HOURS} jam hampir habis.`,
      shortLabel: `Sisa ${formatRelativeDuration(remainingMinutes)}`,
      elapsedLabel: formatRelativeDuration(elapsedMinutes),
      dueLabel,
      isNew,
      isDueSoon,
      isOverdue,
    };
  }

  return {
    isTracked: true,
    priorityRank: 2,
    sortMinutes: remainingMinutes,
    label: isNew ? 'Rujukan baru' : `SLA ${formatRelativeDuration(remainingMinutes)} lagi`,
    tone: isNew ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700',
    helper: isNew
      ? 'Rujukan baru masuk dan belum direspons.'
      : `Masih ada waktu sebelum target respons ${REFERRAL_RESPONSE_SLA_HOURS} jam berakhir.`,
    shortLabel: isNew ? 'Rujukan baru' : `Sisa ${formatRelativeDuration(remainingMinutes)}`,
    elapsedLabel: formatRelativeDuration(elapsedMinutes),
    dueLabel,
    isNew,
    isDueSoon,
    isOverdue,
  };
}

export default function ModulRS({ onDischarge, patients = [], syncLog = [], currentUser = null, onUpdateOwnProfile, externalSubmenu, onExternalSubmenuChange, hideSubmenuGrid = false, onUpdateWorkflowStatus, onUpdateSyncLogStatus }) {
  const diagnosisProfiles = {
    'Diabetes Mellitus Tipe 2 (E11)': {
      diagnosisDetail: 'Kontrol glikemik perlu dipantau ketat pasca pulang.',
      secondaryDiagnosis: 'Risiko komplikasi mikrovaskular',
      diet: 'Diet DM 1500-1700 kalori, pembagian karbohidrat teratur',
      activityLimit: 'Aktivitas ringan bertahap 20-30 menit/hari',
      carePlan: 'Pantau gula darah mandiri dan kepatuhan obat oral/insulin.',
      followUpFacility: 'Puskesmas / Klinik penyakit kronis',
      warningSigns: ['Gula darah drop (<70)', 'Luka memburuk', 'Mual muntah berulang'],
      medications: [{ name: 'Metformin', dose: '500mg', freq: '2x1', time: 'Pagi & Malam', duration: '30 Hari' }],
      comorbiditiesText: 'Obesitas, Dislipidemia',
      proceduresText: 'Edukasi diet DM, Edukasi cek gula darah mandiri',
    },
    'Hipertensi Esensial (I10)': {
      diagnosisDetail: 'Tekanan darah perlu dipantau untuk cegah readmisi.',
      secondaryDiagnosis: 'Risiko penyakit kardiovaskular',
      diet: 'Diet rendah garam (DASH) dan pembatasan natrium',
      activityLimit: 'Jalan santai 30 menit/hari, hindari aktivitas berat mendadak',
      carePlan: 'Pemantauan tekanan darah harian dan evaluasi kepatuhan antihipertensi.',
      followUpFacility: 'Puskesmas hipertensi / poli interna',
      warningSigns: ['Nyeri dada kronis', 'Sesak napas', 'Tensi melonjak (>180/120)'],
      medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
      comorbiditiesText: 'Dislipidemia',
      proceduresText: 'Edukasi kontrol tekanan darah, Konseling gaya hidup',
    },
    'Diabetes & Hipertensi': {
      diagnosisDetail: 'Perlu transisi terintegrasi untuk kontrol gula darah dan tekanan darah.',
      secondaryDiagnosis: 'Risiko sindrom metabolik',
      diet: 'Diet DM rendah gula dan rendah garam',
      activityLimit: 'Aktivitas ringan terukur dengan pemantauan gejala',
      carePlan: 'Pantau gula darah dan tekanan darah, koordinasi follow-up lintas layanan.',
      followUpFacility: 'Puskesmas prolanis / poli penyakit dalam',
      warningSigns: ['Gula darah drop (<70)', 'Tensi melonjak (>180/120)', 'Sesak napas'],
      medications: [
        { name: 'Metformin', dose: '500mg', freq: '2x1', time: 'Pagi & Malam', duration: '30 Hari' },
        { name: 'Captopril', dose: '12.5mg', freq: '1x1', time: 'Malam', duration: '30 Hari' },
      ],
      comorbiditiesText: 'Obesitas, Dislipidemia',
      proceduresText: 'Edukasi DM, Konseling hipertensi, Rekonsiliasi obat',
    },
    'Gagal Jantung (CHF) - Komorbid': {
      diagnosisDetail: 'Perlu monitoring gejala overload cairan dan kepatuhan obat.',
      secondaryDiagnosis: 'Hipertensi / penyakit jantung iskemik',
      diet: 'Diet rendah garam dan pembatasan cairan sesuai instruksi dokter',
      activityLimit: 'Aktivitas bertahap, istirahat bila sesak, hindari beban berat',
      carePlan: 'Pantau berat badan harian, edema, sesak, dan kepatuhan diuretik.',
      followUpFacility: 'Puskesmas dengan koordinasi poli jantung',
      warningSigns: ['Sesak napas', 'Berat badan naik cepat', 'Nyeri dada kronis'],
      medications: [
        { name: 'Furosemide', dose: '40mg', freq: '1x1', time: 'Pagi', duration: '14 Hari' },
        { name: 'Bisoprolol', dose: '2.5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' },
      ],
      comorbiditiesText: 'Hipertensi, CKD',
      proceduresText: 'Edukasi timbang harian, Edukasi pembatasan cairan',
    },
  };

  const dischargeChecklistOptions = [
    { id: 'reconciliation_obat', label: 'Rekonsiliasi obat selesai' },
    { id: 'resume_medis', label: 'Resume medis pulang lengkap' },
    { id: 'kontrol_terjadwal', label: 'Kontrol lanjutan sudah terjadwal' },
      { id: 'caregiver_terkonfirmasi', label: 'Pendamping/keluarga siap menerima pasien' },
    { id: 'edukasi_pasien', label: 'Edukasi pasien selesai' },
    { id: 'surat_rujukan', label: 'Rujukan/komunikasi ke Puskesmas siap' },
  ];

  const educationChecklistOptions = [
    { id: 'paham_obat', label: 'Paham aturan obat' },
    { id: 'paham_diet', label: 'Paham diet dan hidrasi' },
    { id: 'paham_aktivitas', label: 'Paham batas aktivitas' },
    { id: 'paham_tanda_bahaya', label: 'Paham tanda bahaya' },
    { id: 'paham_followup', label: 'Paham jadwal dan lokasi kontrol' },
    { id: 'paham_monitoring_mandiri', label: 'Paham monitoring mandiri di rumah' },
  ];

  const createInitialFormData = () => ({
    nik: '',
    name: '',
    gender: '',
    age: '',
    phone: '',
    addressLine: '',
    addressVillage: '',
    addressDistrict: '',
    addressCity: 'Subang',
    addressPostalCode: '',
    diagnosis: 'Diabetes Mellitus Tipe 2 (E11)',
    diagnosisDetail: '',
    secondaryDiagnosis: '',
    laceAcuteAdmission: '',
    laceComorbidityScore: '',
    laceEmergencyVisits: '',
    mrsDate: '',
    krsDate: '',
    los: '',
    roomUnit: '',
    doctorName: '',
    weight: '',
    height: '',
    bmi: '',
    sys: '',
    dia: '',
    gds: '',
    gdp: '',
    hba1c: '',
    cholesterol: '',
    allergies: '',
    functionalStatus: 'Mandiri',
    dischargeCondition: 'Stabil',
    caregiverName: '',
    caregiverPhone: '',
    accessAccountMode: 'keluarga',
    appointmentDate: '',
    appointmentTime: '',
    followUpFacility: currentUser?.profileSettings?.defaultFollowUpFacility || '',
    followUpOverrideReason: '',
    transportPlan: 'Kendaraan pribadi / keluarga',
    diet: '',
    activityLimit: '',
    carePlan: '',
    followUpNotes: '',
    comorbiditiesText: '',
    proceduresText: '',
    dischargeChecklist: [],
    educationChecklist: [],
  });

  const [formData, setFormData] = useState(createInitialFormData);
  const [meds, setMeds] = useState([createDefaultMedication()]);
  const [warningSigns, setWarningSigns] = useState([]);
  const [dischargedPatient, setDischargedPatient] = useState(null);
  const [rsSubmenuInternal, setRsSubmenuInternal] = useState('dashboard');
  const rsSubmenu = externalSubmenu !== undefined ? externalSubmenu : rsSubmenuInternal;
  const setRsSubmenu = (value) => {
    setRsSubmenuInternal(value);
    if (onExternalSubmenuChange) onExternalSubmenuChange(value);
  };
  const [rsListQuery, setRsListQuery] = useState('');
  const [rsListRiskFilter, setRsListRiskFilter] = useState('ALL');
  const [rsReportRiskFilter, setRsReportRiskFilter] = useState('ALL');
  const [rsReportWorkflowFilter, setRsReportWorkflowFilter] = useState('ALL');
  const [rsReportFacilityFilter, setRsReportFacilityFilter] = useState('ALL');
  const [settingsSavedMessage, setSettingsSavedMessage] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [workflowSaveState, setWorkflowSaveState] = useState({});
  const [referralQueueState, setReferralQueueState] = useState({});
  const [rsReferralSearch, setRsReferralSearch] = useState('');
  const [rsReferralStatusFilter, setRsReferralStatusFilter] = useState('ALL');
  const [sidebarSections, setSidebarSections] = useState({
    summary: true,
    actions: true,
  });
  const [profileSettings, setProfileSettings] = useState(() => ({
    displayName: currentUser?.displayName || currentUser?.username || 'Petugas RS',
    roleLabel: currentUser?.role || 'rs',
    unitName: 'Ruang Transisi Internal',
    extension: '4301',
    defaultFollowUpFacility: 'Puskesmas Subang Kota',
    autoPrintSummary: true,
    notifyPuskesmas: true,
    ...(currentUser?.profileSettings || {}),
  }));
  const {
    notificationHistory,
    setNotificationHistory,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    unreadNotificationCount: rsUnreadNotificationCount,
    clearNotificationHistory,
    markNotificationRead,
  } = useModuleNotifications({
    scopeAttribute: 'rs',
  });

  const warningOptions = ['Nyeri dada kronis', 'Sesak napas', 'Pusing berputar/Pingsan', 'Gula darah drop (<70)', 'Tensi melonjak (>180/120)', 'Luka memburuk', 'Mual muntah berulang', 'Berat badan naik cepat'];

  const parseListText = (value) => value
    .split(/,|\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  const toFormFieldValue = (value) => (value === null || value === undefined ? '' : String(value));

  const openDischargeFormForPatient = (patient) => {
    const baseFormData = createInitialFormData();

    if (!patient) {
      setFormData(baseFormData);
      setWarningSigns([]);
      setMeds([createDefaultMedication()]);
      setDischargedPatient(null);
      setRsSubmenu('form');
      return;
    }

    const laceComponents = patient.laceComponents || {};
    setFormData({
      ...baseFormData,
      nik: toFormFieldValue(patient.nik),
      name: toFormFieldValue(patient.name),
      gender: toFormFieldValue(patient.gender),
      age: toFormFieldValue(patient.age),
      phone: toFormFieldValue(patient.phone),
      addressLine: toFormFieldValue(patient.addressLine),
      addressVillage: toFormFieldValue(patient.addressVillage),
      addressDistrict: toFormFieldValue(patient.addressDistrict),
      addressCity: toFormFieldValue(patient.addressCity || baseFormData.addressCity),
      addressPostalCode: toFormFieldValue(patient.addressPostalCode),
      diagnosis: toFormFieldValue(patient.diagnosis || baseFormData.diagnosis),
      diagnosisDetail: toFormFieldValue(patient.diagnosisDetail),
      secondaryDiagnosis: toFormFieldValue(patient.secondaryDiagnosis),
      laceAcuteAdmission: toFormFieldValue(laceComponents.acuteAdmission),
      laceComorbidityScore: toFormFieldValue(laceComponents.comorbidity),
      laceEmergencyVisits: toFormFieldValue(laceComponents.emergencyVisits),
      mrsDate: toFormFieldValue(patient.mrsDate),
      krsDate: toFormFieldValue(patient.krsDate),
      los: toFormFieldValue(patient.los),
      roomUnit: toFormFieldValue(patient.roomUnit),
      doctorName: toFormFieldValue(patient.doctorName),
      weight: toFormFieldValue(patient.weight),
      height: toFormFieldValue(patient.height),
      bmi: toFormFieldValue(patient.bmi),
      sys: toFormFieldValue(patient.sys),
      dia: toFormFieldValue(patient.dia),
      gds: toFormFieldValue(patient.gds),
      gdp: toFormFieldValue(patient.gdp),
      hba1c: toFormFieldValue(patient.hba1c),
      cholesterol: toFormFieldValue(patient.cholesterol),
      allergies: toFormFieldValue(patient.allergies),
      functionalStatus: toFormFieldValue(patient.functionalStatus || baseFormData.functionalStatus),
      dischargeCondition: toFormFieldValue(patient.dischargeCondition || baseFormData.dischargeCondition),
      caregiverName: toFormFieldValue(patient.caregiverName),
      caregiverPhone: toFormFieldValue(patient.caregiverPhone),
      accessAccountMode: toFormFieldValue(patient.accessAccount?.mode || baseFormData.accessAccountMode),
      appointmentDate: toFormFieldValue(patient.appointmentDate),
      appointmentTime: toFormFieldValue(patient.appointmentTime),
      followUpFacility: toFormFieldValue(patient.followUpFacility || baseFormData.followUpFacility),
      followUpOverrideReason: toFormFieldValue(patient.followUpOverrideReason),
      transportPlan: toFormFieldValue(patient.transportPlan || baseFormData.transportPlan),
      diet: toFormFieldValue(patient.diet),
      activityLimit: toFormFieldValue(patient.activityLimit),
      carePlan: toFormFieldValue(patient.carePlan),
      followUpNotes: toFormFieldValue(patient.followUpNotes),
      comorbiditiesText: Array.isArray(patient.comorbidities) ? patient.comorbidities.join(', ') : '',
      proceduresText: Array.isArray(patient.procedures) ? patient.procedures.join(', ') : '',
      dischargeChecklist: Array.isArray(patient.dischargeChecklist) ? [...patient.dischargeChecklist] : [],
      educationChecklist: Array.isArray(patient.educationChecklist) ? [...patient.educationChecklist] : [],
    });
    setWarningSigns(Array.isArray(patient.warningSigns) ? [...patient.warningSigns] : []);
    setMeds(
      Array.isArray(patient.medications) && patient.medications.length > 0
        ? patient.medications.map((medication) => createDefaultMedication(medication))
        : [createDefaultMedication()]
    );
    setDischargedPatient(null);
    setRsSubmenu('form');
  };

  const laceLosScore = getLaceLosScore(formData.los);
  const laceAcuteAdmissionScore = formData.laceAcuteAdmission === '' ? null : Number(formData.laceAcuteAdmission);
  const laceComorbidityScore = formData.laceComorbidityScore === '' ? null : Number(formData.laceComorbidityScore);
  const laceEmergencyVisitScore = formData.laceEmergencyVisits === '' ? null : Number(formData.laceEmergencyVisits);
  const laceScore = [laceLosScore, laceAcuteAdmissionScore, laceComorbidityScore, laceEmergencyVisitScore].every((score) => score !== null && Number.isFinite(score))
    ? laceLosScore + laceAcuteAdmissionScore + laceComorbidityScore + laceEmergencyVisitScore
    : null;
  const riskPreview = getLaceRiskLabel(laceScore);
  const dischargeReadiness = Math.round((formData.dischargeChecklist.length / dischargeChecklistOptions.length) * 100 || 0);
  const educationReadiness = Math.round((formData.educationChecklist.length / educationChecklistOptions.length) * 100 || 0);
  const comorbiditiesPreview = parseListText(formData.comorbiditiesText || '');
  const proceduresPreview = parseListText(formData.proceduresText || '');
  const selectedLaceAcuteAdmission = laceAcuteAdmissionOptions.find((option) => option.value === formData.laceAcuteAdmission);
  const selectedLaceComorbidity = laceComorbidityOptions.find((option) => option.value === formData.laceComorbidityScore);
  const selectedLaceEmergencyVisit = laceEmergencyVisitOptions.find((option) => option.value === formData.laceEmergencyVisits);
  const districtOptions = Array.from(new Set(subangPuskesmasDirectory.map((item) => item.district))).sort((left, right) => left.localeCompare(right));
  const recommendedPuskesmasOptions = getRecommendedPuskesmasByDistrict(formData.addressDistrict, riskPreview, formData.addressVillage, formData.addressLine);
  const recommendedPuskesmas = recommendedPuskesmasOptions[0] || null;
  const selectedFollowUpFacility = findPuskesmasByName(formData.followUpFacility);
  const selectedFacilityIsRecommended = Boolean(selectedFollowUpFacility && recommendedPuskesmasOptions.some((item) => item.name === selectedFollowUpFacility.name));
  const routingValidationItems = [
    { label: 'Alamat domisili lengkap', complete: Boolean(formData.addressLine && formData.addressDistrict) },
    { label: 'Fasilitas follow-up dipilih', complete: Boolean(formData.followUpFacility) },
    { label: 'Pendamping tercatat', complete: Boolean(formData.caregiverName && formData.caregiverPhone) },
    { label: 'Jadwal kontrol tersedia', complete: Boolean(formData.appointmentDate && formData.appointmentTime) },
  ];
  const routingQuality = !formData.addressDistrict || !formData.followUpFacility
    ? { label: 'Belum lengkap', tone: 'bg-amber-100 text-amber-700', note: 'Alamat domisili dan fasilitas follow-up harus lengkap.' }
    : recommendedPuskesmasOptions.length === 0
      ? { label: 'Perlu verifikasi manual', tone: 'bg-rose-100 text-rose-700', note: 'Kecamatan belum punya peta routing otomatis. Pilih fasilitas secara manual.' }
      : selectedFacilityIsRecommended
        ? { label: 'Presisi tinggi', tone: 'bg-emerald-100 text-emerald-700', note: 'Fasilitas follow-up sudah sesuai rekomendasi wilayah pasien.' }
        : { label: 'Perlu verifikasi', tone: 'bg-amber-100 text-amber-700', note: 'Pilihan fasilitas di luar rekomendasi wilayah. Pastikan alasan rujukan jelas.' };
  const clinicalFlags = [
    Number(formData.sys) >= 160 ? 'Tekanan darah sistolik masih tinggi saat pulang' : null,
    Number(formData.gds) >= 200 ? 'Gula darah masih tinggi, perlu pemantauan dini' : null,
    formData.gdp && Number(formData.gdp) >= 126 ? 'GDP masih tinggi, evaluasi kontrol glikemik perlu dipercepat' : null,
    formData.hba1c && Number(formData.hba1c) >= 8 ? 'HbA1c tinggi, edukasi dan follow-up perlu diperketat' : null,
    formData.cholesterol && Number(formData.cholesterol) >= 240 ? 'Kolesterol sangat tinggi, perlu follow-up klinis prioritas' : null,
    laceScore !== null && laceScore >= 10 ? 'Pasien berisiko tinggi readmisi' : null,
    !formData.caregiverName ? 'Pendamping belum diisi' : null,
    !formData.addressLine || !formData.addressDistrict ? 'Alamat domisili pasien belum lengkap untuk routing Puskesmas' : null,
  ].filter(Boolean);
  const rsPatients = [...patients].sort((left, right) => new Date(right.lastUpdate || 0) - new Date(left.lastUpdate || 0));
  const currentRsUnit = profileSettings.unitName || currentUser?.profileSettings?.unitName || '';
  const canRespondToReferrals = currentUser?.role === 'rs' && currentUser?.profileSettings?.isUnitAdmin === true;
  const rsReferralQueue = syncLog
    .filter((entry) => entry.type === 'REFERRAL')
    .filter((entry) => normalizeValue(parseReferralDestination(entry.to).hospitalName) === normalizeValue(currentRsUnit))
    .map((entry) => ({
      ...entry,
      patientRecord: rsPatients.find((patient) => Number(patient.id) === Number(entry.patientId))
        || rsPatients.find((patient) => patient.name === entry.patient)
        || null,
      destination: parseReferralDestination(entry.to),
      slaMeta: getReferralResponseSlaMeta(entry.timestamp, entry.status),
    }))
    .sort((left, right) => {
      const leftPriority = left.slaMeta?.priorityRank ?? 9;
      const rightPriority = right.slaMeta?.priorityRank ?? 9;

      if (leftPriority !== rightPriority) {
        return leftPriority - rightPriority;
      }

      const leftSortMinutes = left.slaMeta?.sortMinutes ?? Number.POSITIVE_INFINITY;
      const rightSortMinutes = right.slaMeta?.sortMinutes ?? Number.POSITIVE_INFINITY;
      if (leftSortMinutes !== rightSortMinutes) {
        return leftSortMinutes - rightSortMinutes;
      }

      return Number(right.id || 0) - Number(left.id || 0);
    });
  const rsSubmenuItems = [
    { id: 'dashboard', label: 'Dasbor', icon: BarChart3, description: 'Ringkasan discharge harian' },
    { id: 'form', label: 'Form E-Discharge Planning', icon: FileText, description: 'Input serah terima & discharge' },
    { id: 'list', label: 'Daftar Pasien/Discharge', icon: ClipboardList, description: 'Resume pasien terdaftar' },
    { id: 'referrals', label: 'Antrean Rujukan', icon: ArrowRightLeft, description: 'Respons rujukan masuk untuk RS tujuan', badge: rsReferralQueue.filter((entry) => entry.status === 'PENDING_CONFIRMATION').length },
    { id: 'reports', label: 'Laporan', icon: Printer, description: 'Rekap discharge dan follow-up' },
    { id: 'settings', label: 'Pengaturan Profil', icon: User, description: 'Profil unit dan preferensi' },
  ];
  const rsHighRiskPatients = rsPatients.filter((patient) => patient.risk === 'TINGGI');
  const rsTodayDischarges = rsPatients.filter((patient) => patient.krsDate === new Date().toISOString().split('T')[0]);
  const rsPendingFollowUp = rsPatients.filter((patient) => !patient.followUpFacility || !patient.appointmentDate || !patient.caregiverName || !patient.addressLine || !patient.addressDistrict);
  const rsSyncFailures = syncLog.filter((entry) => entry.status === 'FAILED');
  const rsPendingReferralResponses = rsReferralQueue.filter((entry) => entry.status === 'PENDING_CONFIRMATION' || entry.status === 'SENT');
  const rsAcceptedReferralResponses = rsReferralQueue.filter((entry) => entry.status === 'ACCEPTED_BY_HOSPITAL');
  const rsNewReferralResponses = rsPendingReferralResponses.filter((entry) => entry.slaMeta?.isNew);
  const rsDueSoonReferralResponses = rsPendingReferralResponses.filter((entry) => entry.slaMeta?.isDueSoon);
  const rsOverdueReferralResponses = rsPendingReferralResponses.filter((entry) => entry.slaMeta?.isOverdue);
  const rsNotificationSignals = [
    rsOverdueReferralResponses.length > 0
      ? {
          id: 'overdue-referrals',
          signature: `overdue-referrals:${rsOverdueReferralResponses.map((item) => item.id).join(',')}`,
          tone: 'danger',
          title: 'SLA rujukan terlewat',
          description: `${rsOverdueReferralResponses.length} rujukan ke ${currentRsUnit || 'RS'} melewati batas respons ${REFERRAL_RESPONSE_SLA_HOURS} jam.`,
          actionLabel: 'Prioritaskan antrean rujukan',
          targetSubmenu: 'referrals',
        }
      : null,
    rsNewReferralResponses.length > 0
      ? {
          id: 'new-referrals',
          signature: `new-referrals:${rsNewReferralResponses.map((item) => item.id).join(',')}`,
          tone: 'warning',
          title: 'Rujukan baru belum direspons',
          description: `${rsNewReferralResponses.length} rujukan baru masuk dan menunggu keputusan RS.`,
          actionLabel: 'Buka antrean rujukan',
          targetSubmenu: 'referrals',
        }
      : null,
    rsPendingReferralResponses.length > 0
      ? {
          id: 'incoming-referrals',
          signature: `incoming-referrals:${rsPendingReferralResponses.map((item) => item.id).join(',')}`,
          tone: rsDueSoonReferralResponses.length > 0 ? 'warning' : 'info',
          title: 'Rujukan masuk menunggu respons',
          description: rsDueSoonReferralResponses.length > 0
            ? `${rsDueSoonReferralResponses.length} rujukan mendekati SLA respons dan ${rsPendingReferralResponses.length} total masih belum dijawab.`
            : `${rsPendingReferralResponses.length} rujukan ke ${currentRsUnit || 'RS'} belum diberi jawaban.`,
          actionLabel: 'Buka antrean rujukan',
          targetSubmenu: 'referrals',
        }
      : null,
    rsPendingFollowUp.length > 0
      ? {
          id: 'pending-followup',
          signature: `pending-followup:${rsPendingFollowUp.length}`,
          tone: 'warning',
          title: 'Serah terima belum lengkap',
          description: `${rsPendingFollowUp.length} pasien masih butuh data follow-up atau pendamping.`,
          actionLabel: 'Buka daftar discharge',
          targetSubmenu: 'list',
        }
      : null,
    rsHighRiskPatients.length > 0
      ? {
          id: 'high-risk',
          signature: `high-risk:${rsHighRiskPatients.length}`,
          tone: 'danger',
          title: 'Pasien risiko tinggi aktif',
          description: `${rsHighRiskPatients.length} pasien perlu koordinasi transisi lebih ketat.`,
          actionLabel: 'Lihat dasbor',
          targetSubmenu: 'dashboard',
        }
      : null,
    rsTodayDischarges.length > 0
      ? {
          id: 'today-discharges',
          signature: `today-discharges:${rsTodayDischarges.length}`,
          tone: 'info',
          title: 'Discharge hari ini',
          description: `${rsTodayDischarges.length} pasien keluar rawat inap pada hari ini.`,
          actionLabel: 'Tinjau ringkasan',
          targetSubmenu: 'dashboard',
        }
      : null,
    rsSyncFailures.length > 0
      ? {
          id: 'sync-failures',
          signature: `sync-failures:${rsSyncFailures.length}`,
          tone: 'danger',
          title: 'Sinkronisasi perlu dicek',
          description: `${rsSyncFailures.length} log sinkronisasi gagal perlu ditinjau.`,
          actionLabel: 'Buka laporan',
          targetSubmenu: 'reports',
        }
      : null,
  ].filter(Boolean);
  const rsNotificationSignature = JSON.stringify(rsNotificationSignals.map((item) => item.signature));
  const workflowStatusOptions = [
    { value: 'draft_handoff', label: 'Draf serah terima', tone: 'bg-amber-100 text-amber-700', note: 'Data follow-up atau pendamping belum lengkap' },
    { value: 'resume_completed', label: 'Resume selesai', tone: 'bg-blue-100 text-blue-700', note: 'Resume lengkap dan siap diverifikasi unit' },
    { value: 'sync_pending', label: 'Menunggu sinkronisasi', tone: 'bg-slate-100 text-slate-700', note: 'Resume sudah dibuat tetapi log sinkronisasi belum terlihat' },
    { value: 'awaiting_puskesmas', label: 'Perlu konfirmasi Puskesmas', tone: 'bg-rose-100 text-rose-700', note: 'Pasien butuh konfirmasi layanan lanjutan' },
    { value: 'followup_active', label: 'Tindak lanjut berjalan', tone: 'bg-emerald-100 text-emerald-700', note: 'Sudah ada follow-up aktif dari layanan lanjutan' },
    { value: 'closed', label: 'Kasus ditutup', tone: 'bg-violet-100 text-violet-700', note: 'Episode discharge selesai dipantau' },
  ];
  const rsPatientsByFacility = Object.entries(rsPatients.reduce((accumulator, patient) => {
    const facility = patient.followUpFacility || 'Belum ditentukan';
    accumulator[facility] = (accumulator[facility] || 0) + 1;
    return accumulator;
  }, {})).sort((left, right) => right[1] - left[1]).slice(0, 6);
  const rsRiskSummary = ['TINGGI', 'SEDANG', 'RENDAH'].map((risk) => ({
    risk,
    total: rsPatients.filter((patient) => patient.risk === risk).length,
  }));
  const printHeader = {
    hospitalName: profileSettings.unitName || 'RSUD Kabupaten Subang',
    serviceLine: 'Sistem Transisi Care (STC) - Resume Medis Pulang & Rujuk Balik',
    roleLabel: profileSettings.roleLabel || currentUser?.role || 'rs',
    officerName: profileSettings.displayName || currentUser?.displayName || currentUser?.username || 'Petugas RS',
    extension: profileSettings.extension || '-',
  };
  const rsFilteredPatients = rsPatients.filter((patient) => {
    const query = rsListQuery.trim().toLowerCase();

    if (query && !`${patient.name} ${patient.nik} ${patient.diagnosis} ${patient.followUpFacility || ''} ${patient.addressDistrict || ''} ${patient.addressLine || ''}`.toLowerCase().includes(query)) {
      return false;
    }

    if (rsListRiskFilter !== 'ALL' && patient.risk !== rsListRiskFilter) {
      return false;
    }

    return true;
  });

  useEffect(() => {
    setProfileSettings((prev) => ({
      ...prev,
      displayName: currentUser?.displayName || currentUser?.username || prev.displayName,
      roleLabel: currentUser?.role || prev.roleLabel,
      ...((currentUser?.profileSettings || {})),
    }));
  }, [currentUser]);

  useEffect(() => {
    if (!formData.followUpFacility && profileSettings.defaultFollowUpFacility) {
      setFormData((prev) => ({
        ...prev,
        followUpFacility: profileSettings.defaultFollowUpFacility,
      }));
    }
  }, [formData.followUpFacility, profileSettings.defaultFollowUpFacility]);

  useEffect(() => {
    if (!recommendedPuskesmas) {
      return;
    }

    setFormData((prev) => {
      if (prev.followUpFacility && prev.followUpFacility !== profileSettings.defaultFollowUpFacility) {
        return prev;
      }

      return {
        ...prev,
        followUpFacility: recommendedPuskesmas.name,
      };
    });
  }, [recommendedPuskesmas, profileSettings.defaultFollowUpFacility]);

  const getRsWorkflowStatus = (patient) => {
    const manualStatus = workflowStatusOptions.find((option) => option.value === patient.workflowStatus);

    if (manualStatus) {
      return {
        ...manualStatus,
        note: patient.workflowNote || manualStatus.note,
      };
    }

    const dischargeSync = syncLog.find((entry) => entry.patient === patient.name && entry.type === 'DISCHARGE');
    const followUpSync = syncLog.find((entry) => entry.patient === patient.name && /Puskesmas|Telemonitoring|Review Obat|Koordinasi Keluarga|Kunjungan rumah/i.test(entry.from || entry.source || ''));

    if (!patient.followUpFacility || !patient.appointmentDate || !patient.caregiverName || !patient.addressLine || !patient.addressDistrict) {
      return { label: 'Draf serah terima', tone: 'bg-amber-100 text-amber-700', note: 'Data alamat, follow-up, atau pendamping belum lengkap' };
    }

    if (!dischargeSync) {
      return { label: 'Menunggu sinkronisasi', tone: 'bg-slate-100 text-slate-700', note: 'Resume sudah dibuat tetapi log sinkronisasi belum terlihat' };
    }

    if (patient.risk === 'TINGGI' && !followUpSync) {
      return { label: 'Perlu konfirmasi Puskesmas', tone: 'bg-rose-100 text-rose-700', note: 'Pasien risiko tinggi butuh outreach dini' };
    }

    if (followUpSync) {
      return { label: 'Tindak lanjut berjalan', tone: 'bg-emerald-100 text-emerald-700', note: 'Sudah ada catatan follow-up dari layanan lanjutan' };
    }

    return { label: 'Siap transisi', tone: 'bg-blue-100 text-blue-700', note: 'Resume lengkap dan sinkronisasi discharge tercatat' };
  };

  const getRsWorkflowFilterValue = (patient) => {
    if (patient.workflowStatus) {
      return patient.workflowStatus;
    }

    const workflowStatus = getRsWorkflowStatus(patient).label;
    if (workflowStatus === 'Draf serah terima') {
      return 'draft_handoff';
    }
    if (workflowStatus === 'Menunggu sinkronisasi') {
      return 'sync_pending';
    }
    if (workflowStatus === 'Perlu konfirmasi Puskesmas') {
      return 'awaiting_puskesmas';
    }
    if (workflowStatus === 'Tindak lanjut berjalan') {
      return 'followup_active';
    }
    if (workflowStatus === 'Siap transisi') {
      return 'ready_transition';
    }
    return 'resume_completed';
  };

  const rsReportFacilityOptions = Array.from(new Set(rsPatients.map((patient) => patient.followUpFacility).filter(Boolean))).sort((left, right) => left.localeCompare(right));
  const rsReportPatients = rsPatients.filter((patient) => {
    if (rsReportRiskFilter !== 'ALL' && patient.risk !== rsReportRiskFilter) {
      return false;
    }

    if (rsReportWorkflowFilter !== 'ALL' && getRsWorkflowFilterValue(patient) !== rsReportWorkflowFilter) {
      return false;
    }

    if (rsReportFacilityFilter !== 'ALL' && patient.followUpFacility !== rsReportFacilityFilter) {
      return false;
    }

    return true;
  });
  const rsReportPatientsByFacility = Object.entries(rsReportPatients.reduce((accumulator, patient) => {
    const facility = patient.followUpFacility || 'Belum ditentukan';
    accumulator[facility] = (accumulator[facility] || 0) + 1;
    return accumulator;
  }, {})).sort((left, right) => right[1] - left[1]).slice(0, 6);
  const rsReportRiskSummary = ['TINGGI', 'SEDANG', 'RENDAH'].map((risk) => ({
    risk,
    total: rsReportPatients.filter((patient) => patient.risk === risk).length,
  }));
  const filteredRsReferralQueue = rsReferralQueue.filter((entry) => {
    if (rsReferralStatusFilter !== 'ALL' && entry.status !== rsReferralStatusFilter) {
      return false;
    }

    const query = rsReferralSearch.trim().toLowerCase();
    if (!query) {
      return true;
    }

    return `${entry.patient} ${entry.from || ''} ${entry.to || ''} ${entry.detail || ''} ${entry.patientRecord?.diagnosis || ''}`
      .toLowerCase()
      .includes(query);
  });

  const addMed = () => setMeds([...meds, createDefaultMedication()]);
  const updateMed = (index, field, value) => {
    const newMeds = [...meds];
    newMeds[index][field] = value;
    setMeds(newMeds);
  };
  const removeMed = (index) => setMeds(meds.filter((_, i) => i !== index));

  const handleWarningToggle = (sym) => {
    if (warningSigns.includes(sym)) setWarningSigns(warningSigns.filter(s => s !== sym));
    else setWarningSigns([...warningSigns, sym]);
  };

  const handleChecklistToggle = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((item) => item !== value)
        : [...prev[field], value],
    }));
  };

  const toggleSidebarSection = (section) => {
    setSidebarSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const scrollToElement = (elementId) => {
    document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const applyDiagnosisProfile = () => {
    const profile = diagnosisProfiles[formData.diagnosis];
    if (!profile) {
      return;
    }

    setFormData((prev) => ({
      ...prev,
      diagnosisDetail: profile.diagnosisDetail,
      secondaryDiagnosis: profile.secondaryDiagnosis,
      diet: profile.diet,
      activityLimit: profile.activityLimit,
      carePlan: profile.carePlan,
      followUpFacility: recommendedPuskesmas?.name || profile.followUpFacility,
      comorbiditiesText: profile.comorbiditiesText,
      proceduresText: profile.proceduresText,
      followUpNotes: prev.followUpNotes || 'Monitoring 48-72 jam pertama dan evaluasi kepatuhan saat kontrol.',
    }));
    setWarningSigns(profile.warningSigns);
    setMeds(profile.medications.map((medication) => createDefaultMedication(medication)));
  };

  const handleProfileSettingsSubmit = async (event) => {
    event.preventDefault();
    setIsSavingProfile(true);
    setSettingsSavedMessage('');

    try {
      await onUpdateOwnProfile({
        displayName: profileSettings.displayName,
        profileSettings: {
          roleLabel: profileSettings.roleLabel,
          unitName: profileSettings.unitName,
          extension: profileSettings.extension,
          defaultFollowUpFacility: profileSettings.defaultFollowUpFacility,
          autoPrintSummary: profileSettings.autoPrintSummary,
          notifyPuskesmas: profileSettings.notifyPuskesmas,
        },
      });
      setSettingsSavedMessage('Preferensi Modul RS berhasil disimpan ke profil pengguna.');
    } catch (error) {
      setSettingsSavedMessage(error.message || 'Gagal menyimpan preferensi Modul RS.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleWorkflowStatusChange = async (patient, workflowStatus) => {
    const nextOption = workflowStatusOptions.find((option) => option.value === workflowStatus);

    setWorkflowSaveState((prev) => ({
      ...prev,
      [patient.id]: { saving: true, message: '' },
    }));

    try {
      await onUpdateWorkflowStatus(patient.id, {
        workflowStatus,
        workflowNote: patient.workflowNote || nextOption?.note || '',
      });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: 'Status tersimpan.' },
      }));
    } catch (error) {
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: error.message || 'Gagal menyimpan status.' },
      }));
    }
  };

  const handleWorkflowNoteChange = async (patient, workflowNote) => {
    setWorkflowSaveState((prev) => ({
      ...prev,
      [patient.id]: { saving: true, message: '' },
    }));

    try {
      await onUpdateWorkflowStatus(patient.id, {
        workflowStatus: patient.workflowStatus || 'resume_completed',
        workflowNote,
      });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: 'Catatan tersimpan.' },
      }));
    } catch (error) {
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: error.message || 'Gagal menyimpan catatan.' },
      }));
    }
  };

  const handleReferralQueueFieldChange = (logId, field, value) => {
    setReferralQueueState((prev) => ({
      ...prev,
      [logId]: {
        ...(prev[logId] || {}),
        [field]: value,
      },
    }));
  };

  const handleReferralQueueStatusUpdate = async (log, nextStatus = null) => {
    const localState = referralQueueState[log.id] || {};
    const status = nextStatus || localState.status || log.status;
    const statusNote = String(localState.statusNote || '').trim();

    setReferralQueueState((prev) => ({
      ...prev,
      [log.id]: {
        ...(prev[log.id] || {}),
        status,
        saving: true,
        message: '',
      },
    }));

    try {
      await onUpdateSyncLogStatus(log.id, {
        status,
        statusNote,
      });
      setReferralQueueState((prev) => ({
        ...prev,
        [log.id]: {
          status,
          statusNote: '',
          saving: false,
          message: 'Status rujukan berhasil diperbarui.',
        },
      }));
    } catch (error) {
      setReferralQueueState((prev) => ({
        ...prev,
        [log.id]: {
          ...(prev[log.id] || {}),
          status,
          saving: false,
          message: error.message || 'Gagal memperbarui status rujukan.',
        },
      }));
    }
  };

  useEffect(() => {
    if (formData.mrsDate && formData.krsDate) {
      const start = new Date(formData.mrsDate);
      const end = new Date(formData.krsDate);
      if (end >= start) {
        const diffDays = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24));
        setFormData(prev => ({ ...prev, los: diffDays }));
      }
    }
  }, [formData.mrsDate, formData.krsDate]);

  useEffect(() => {
    if (formData.weight && formData.height) {
      const hM = formData.height / 100;
      const bmi = (formData.weight / (hM * hM)).toFixed(1);
      setFormData(prev => ({ ...prev, bmi }));
    }
  }, [formData.weight, formData.height]);

  useEffect(() => {
    setNotificationHistory((prev) => {
      let changed = false;
      const next = [...prev];

      rsNotificationSignals.forEach((signal) => {
        const existingIndex = next.findIndex((entry) => entry.id === signal.id);

        if (existingIndex === -1) {
          next.unshift({
            ...signal,
            read: false,
            createdAt: new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          });
          changed = true;
          return;
        }

        const existing = next[existingIndex];
        if (existing.signature !== signal.signature) {
          next[existingIndex] = {
            ...existing,
            ...signal,
            read: false,
            createdAt: new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          };
          changed = true;
          return;
        }

        const merged = {
          ...existing,
          ...signal,
        };

        if (JSON.stringify(merged) !== JSON.stringify(existing)) {
          next[existingIndex] = merged;
          changed = true;
        }
      });

      const limited = next.slice(0, 12);
      return changed || limited.length !== prev.length ? limited : prev;
    });
  }, [rsNotificationSignature]);

  const openNotificationTarget = useCallback((item) => {
    if (item.targetSubmenu) {
      setRsSubmenu(item.targetSubmenu);
    }

    markNotificationRead(item.id);
    setIsNotificationCenterOpen(false);
  }, [markNotificationRead, setIsNotificationCenterOpen]);

  const handleDischarge = async (e) => {
    e.preventDefault();

    if (laceScore === null) {
      alert('Lengkapi komponen LACE Index terlebih dahulu.');
      return;
    }

    if (!formData.addressLine || !formData.addressDistrict) {
      alert('Lengkapi alamat domisili pasien, terutama alamat lengkap dan kecamatan.');
      return;
    }

    if (!formData.followUpFacility) {
      alert('Pilih fasilitas follow-up Puskesmas terlebih dahulu.');
      return;
    }

    if (recommendedPuskesmasOptions.length > 0 && !selectedFacilityIsRecommended && !formData.followUpOverrideReason.trim()) {
      alert('Isi alasan override karena fasilitas yang dipilih berada di luar rekomendasi wilayah pasien.');
      return;
    }

    if (!formData.caregiverName || !formData.caregiverPhone) {
      alert('Lengkapi nama dan nomor pendamping agar serah terima discharge lengkap.');
      return;
    }

    const dischargePayload = {
      ...formData,
      laceScore,
      laceComponents: {
        los: laceLosScore,
        acuteAdmission: laceAcuteAdmissionScore,
        comorbidity: laceComorbidityScore,
        emergencyVisits: laceEmergencyVisitScore,
        total: laceScore,
      },
      comorbidities: comorbiditiesPreview,
      procedures: proceduresPreview,
      medications: meds.filter(m => m.name !== '').map((medication) => createDefaultMedication(medication)),
      warningSigns,
      vitalHistory: [{
        date: formData.krsDate || new Date().toISOString().split('T')[0],
        sys: parseInt(formData.sys),
        dia: parseInt(formData.dia),
        gds: parseInt(formData.gds),
        gdp: formData.gdp ? parseInt(formData.gdp) : undefined,
        hba1c: formData.hba1c ? Number(formData.hba1c) : undefined,
        cholesterol: formData.cholesterol ? Number(formData.cholesterol) : undefined,
      }],
    };

    try {
      const newPatient = await onDischarge(dischargePayload);
      setDischargedPatient(newPatient);
      setFormData({
        ...createInitialFormData(),
        followUpFacility: profileSettings.defaultFollowUpFacility || currentUser?.profileSettings?.defaultFollowUpFacility || '',
      });
      setMeds([createDefaultMedication()]);
      setWarningSigns([]);
    } catch (error) {
      alert(error.message || 'Gagal menyimpan discharge planning');
    }
  };

  // --- TAMPILAN DISCHARGE SUMMARY (PDF/PRINT MODE) ---
  if (dischargedPatient) {
    return <RsDischargeSummary dischargedPatient={dischargedPatient} printHeader={printHeader} onBack={() => setDischargedPatient(null)} autoPrint={profileSettings.autoPrintSummary} />;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {(rsSubmenu === 'dashboard' || !hideSubmenuGrid) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-visible">
          {rsSubmenu === 'dashboard' && (
            <div className="px-6 py-5 bg-gradient-to-r from-blue-700 to-cyan-600 text-white">
              <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,520px)] lg:items-center lg:gap-6">
                <div className="max-w-3xl text-left lg:self-center">
                  <p className="text-xs uppercase tracking-[0.2em] font-bold text-blue-100">Modul 1 Subang Transisi Care</p>
                  <h2 className="text-2xl font-black mt-2">Rumah Sakit - Pusat Transisi dan Discharge</h2>
                  <p className="text-sm text-blue-50 mt-2">Struktur submenu untuk kerja harian petugas RS: pantau dasbor, isi formulir discharge, telusuri daftar pasien pulang, dan kelola profil unit.</p>
                </div>
            <div className="flex flex-col items-stretch gap-3 lg:items-end">
              {(rsOverdueReferralResponses.length > 0 || rsNewReferralResponses.length > 0) && (
                <button
                  type="button"
                  onClick={() => setRsSubmenu('referrals')}
                  className={`inline-flex items-center gap-2 self-start rounded-full border px-3 py-1.5 text-xs font-black shadow-sm transition-colors lg:self-end ${rsOverdueReferralResponses.length > 0 ? 'border-rose-200/80 bg-rose-50 text-rose-700 hover:bg-rose-100 animate-pulse' : 'border-amber-200/80 bg-amber-50 text-amber-800 hover:bg-amber-100'}`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${rsOverdueReferralResponses.length > 0 ? 'bg-rose-500' : 'bg-amber-500'}`} />
                  {rsOverdueReferralResponses.length > 0
                    ? `${rsOverdueReferralResponses.length} SLA rujukan terlewat`
                    : `${rsNewReferralResponses.length} rujukan baru belum direspons`}
                </button>
              )}
              <ModuleNotificationCenter
                scopeAttribute="rs"
                unreadCount={rsUnreadNotificationCount}
                hasPulse={rsNewReferralResponses.length > 0 || rsOverdueReferralResponses.length > 0}
                activeIconClassName="text-amber-200"
                idleIconClassName="text-blue-50"
                ringClassName="ring-blue-700"
                buttonClassName={rsOverdueReferralResponses.length > 0 ? 'border-rose-200/70 bg-rose-500/15 shadow-lg shadow-rose-950/10 hover:bg-rose-500/20' : ''}
                indicatorClassName={rsOverdueReferralResponses.length > 0 ? 'bg-rose-300' : ''}
                pulseClassName={rsOverdueReferralResponses.length > 0 ? 'border border-rose-300/80 bg-rose-200/35' : 'border border-amber-300/70 bg-amber-200/25'}
                buttonLabel={rsUnreadNotificationCount > 0 ? `${rsUnreadNotificationCount} notifikasi baru` : notificationHistory.length > 0 ? 'Riwayat notifikasi' : 'Notifikasi siap'}
                isOpen={isNotificationCenterOpen}
                onToggle={() => setIsNotificationCenterOpen((prev) => !prev)}
                onClose={() => setIsNotificationCenterOpen(false)}
                headerEyebrow="Pusat Notifikasi"
                headerTitle="Aktivitas RS"
                items={notificationHistory}
                onClear={clearNotificationHistory}
                onOpenItem={openNotificationTarget}
                getItemMeta={(item) => ({
                  icon: item.tone === 'danger' ? Activity : item.tone === 'warning' ? Calendar : ClipboardList,
                  cardClass: item.read
                    ? 'hover:border-blue-200 hover:bg-blue-50/70 border-slate-200 bg-slate-50/80'
                    : item.tone === 'danger'
                      ? 'hover:border-blue-200 hover:bg-blue-50/70 border-red-200 bg-red-50/90'
                      : item.tone === 'warning'
                        ? 'hover:border-blue-200 hover:bg-blue-50/70 border-amber-200 bg-amber-50/90'
                        : 'hover:border-blue-200 hover:bg-blue-50/70 border-blue-200 bg-blue-50/80',
                  iconBadgeClass: item.read
                    ? 'bg-white text-slate-500 border border-slate-200'
                    : item.tone === 'danger'
                      ? 'bg-red-100 text-red-700'
                      : item.tone === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-blue-100 text-blue-700',
                  badgeClass: item.read
                    ? 'bg-white text-slate-500 border border-slate-200'
                    : item.tone === 'danger'
                      ? 'bg-red-100 text-red-700'
                      : item.tone === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-blue-100 text-blue-700',
                  label: item.read ? 'Dibaca' : item.tone === 'danger' ? 'Prioritas' : item.tone === 'warning' ? 'Perlu cek' : 'Info',
                })}
                getItemActionLabel={(item) => item.actionLabel}
                emptyTitle="Belum ada notifikasi"
                emptyDescription="Aktivitas terbaru Modul RS akan muncul di sini sebagai riwayat kerja."
              />
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="rounded-xl border border-cyan-200/70 bg-cyan-50/90 p-3 text-cyan-950 shadow-sm lg:col-span-2">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-cyan-700">Total discharge</p>
                  <p className="text-2xl font-black mt-1">{rsPatients.length}</p>
                </div>
                <div className="rounded-xl border border-rose-200/70 bg-rose-50/90 p-3 text-rose-950 shadow-sm lg:col-span-2">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-rose-700">Risiko tinggi</p>
                  <p className="text-2xl font-black mt-1">{rsHighRiskPatients.length}</p>
                </div>
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/95 p-3 text-amber-950 shadow-sm lg:col-span-2">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-amber-700">Hari ini</p>
                  <p className="text-2xl font-black mt-1">{rsTodayDischarges.length}</p>
                </div>
                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/90 p-3 text-emerald-950 shadow-sm lg:col-span-3">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-700">Follow-up belum lengkap</p>
                  <p className="text-2xl font-black mt-1">{rsPendingFollowUp.length}</p>
                </div>
                <div className={`rounded-xl border p-3 shadow-sm lg:col-span-3 ${rsOverdueReferralResponses.length > 0 ? 'border-rose-200/80 bg-rose-50 text-rose-950 shadow-lg shadow-rose-950/10' : 'border-amber-200/80 bg-amber-50 text-amber-950'}`}>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-violet-700">Rujukan masuk</p>
                  <div className="flex items-center justify-between gap-3">
                    <p className={`text-[10px] uppercase tracking-wider font-bold ${rsOverdueReferralResponses.length > 0 ? 'text-rose-700' : 'text-amber-700'}`}>Batas respons rujukan</p>
                    {rsOverdueReferralResponses.length > 0 && <span className="rounded-full bg-white px-2 py-1 text-[10px] font-black text-rose-700 animate-pulse">Overdue</span>}
                  </div>
                  <p className="text-2xl font-black mt-1">{rsPendingReferralResponses.length}</p>
                  <p className="text-[10px] mt-1 font-medium">{rsOverdueReferralResponses.length > 0 ? `${rsOverdueReferralResponses.length} terlewat` : `${rsDueSoonReferralResponses.length} hampir habis`}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {!hideSubmenuGrid && (
        <div className="px-4 py-4 border-t border-white/10 bg-slate-50">
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {rsSubmenuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRsSubmenu(item.id)}
                className={`rounded-2xl border px-4 py-3 text-left transition-colors ${rsSubmenu === item.id ? 'border-blue-200 bg-blue-50 text-blue-800 shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-xl p-2 ${rsSubmenu === item.id ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-black text-sm">{item.label}</p>
                      </div>
                      <p className="text-xs mt-1 text-slate-500">{item.description}</p>
                    </div>
                  </div>
                  <span className={`min-w-8 h-8 rounded-full inline-flex items-center justify-center text-xs font-black ${rsSubmenu === item.id ? 'bg-white text-blue-700 border border-blue-100' : 'bg-slate-100 text-slate-600'}`}>
                    {item.badge || 0}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
        )}
      </div>
      )}

      {rsSubmenu === 'dashboard' && (
        <RsDashboardSection
          rsPatients={rsPatients}
          rsHighRiskPatients={rsHighRiskPatients}
          rsTodayDischarges={rsTodayDischarges}
          rsPendingFollowUp={rsPendingFollowUp}
          setRsSubmenu={setRsSubmenu}
          setDischargedPatient={setDischargedPatient}
        />
      )}

      {rsSubmenu === 'form' && (
      <div className="grid xl:grid-cols-[minmax(0,1fr)_360px] gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-blue-600 px-6 py-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-blue-200" />
              <div>
                <h2 className="text-xl font-bold">Form E-Discharge Planning</h2>
                <p className="text-xs text-blue-100">Serah terima klinis, edukasi, dan koordinasi follow-up dalam satu workflow.</p>
              </div>
            </div>
            <span className="bg-blue-800/50 text-xs px-3 py-1 rounded-full font-medium">Akses: Perawat/Dokter RS</span>
          </div>

          <form onSubmit={handleDischarge} className="p-6 md:p-8 space-y-8">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-blue-700">Preview Risiko</p>
                <p className="text-2xl font-black text-blue-900 mt-1">{riskPreview}</p>
                <p className="text-xs text-blue-700 mt-1">LACE {laceScore ?? '-'}</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-700">Kesiapan Discharge</p>
                <p className="text-2xl font-black text-emerald-900 mt-1">{dischargeReadiness}%</p>
                <p className="text-xs text-emerald-700 mt-1">{formData.dischargeChecklist.length}/{dischargeChecklistOptions.length} item</p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-amber-700">Edukasi Pasien</p>
                <p className="text-2xl font-black text-amber-900 mt-1">{educationReadiness}%</p>
                <p className="text-xs text-amber-700 mt-1">{formData.educationChecklist.length}/{educationChecklistOptions.length} item</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[10px] uppercase tracking-wider font-bold text-slate-600">Target Follow-up</p>
                <p className="text-sm font-bold text-slate-900 mt-1 line-clamp-2">{formData.followUpFacility || 'Belum ditentukan'}</p>
                <p className="text-xs text-slate-500 mt-1">{formData.appointmentDate || '-'} {formData.appointmentTime || ''}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{recommendedPuskesmas ? `${recommendedPuskesmas.type} • ${recommendedPuskesmas.address}` : 'Isi kecamatan domisili pasien untuk rekomendasi Puskesmas.'}</p>
              </div>
            </div>

          {/* Section 1: Demografi & Rawat Inap */}
          <div id="rs-identitas">
            <h3 className="text-lg font-bold text-slate-800 border-b pb-2 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-500" /> Identitas & Rawat Inap
            </h3>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 md:p-5">
              <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">Identitas Pasien</p>
                  <p className="mt-1 text-sm text-slate-600">Susun identitas utama pasien dengan rapi agar mudah diverifikasi sebelum discharge.</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-6">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-slate-700">NIK</label>
                  <input required type="text" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 shadow-sm transition focus:border-blue-500 focus:ring-blue-500" placeholder="3213..." value={formData.nik} onChange={e => setFormData({...formData, nik: e.target.value})} />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-slate-700">Nama Lengkap</label>
                  <input required type="text" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 shadow-sm transition focus:border-blue-500 focus:ring-blue-500" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">Umur</label>
                  <input required type="number" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 shadow-sm transition focus:border-blue-500 focus:ring-blue-500" value={formData.age} onChange={e => setFormData({...formData, age: e.target.value})} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">Jenis Kelamin</label>
                  <select className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 shadow-sm transition focus:border-blue-500 focus:ring-blue-500" value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}><option value="">Pilih</option><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-sm font-semibold text-slate-700">No. HP</label>
                  <input required type="text" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 shadow-sm transition focus:border-blue-500 focus:ring-blue-500" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50/60 p-4">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-sm font-black text-cyan-900">Alamat Domisili Pasien</p>
                  <p className="text-xs text-cyan-700 mt-1">Dipakai untuk memetakan Puskesmas Subang yang paling dekat secara wilayah kecamatan.</p>
                </div>
                <div className="rounded-xl bg-white border border-cyan-100 px-3 py-2 text-right min-w-[220px]">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-cyan-600">Rekomendasi Puskesmas</p>
                  <p className="text-sm font-black text-slate-900 mt-1">{recommendedPuskesmas?.name || 'Belum ada'}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{recommendedPuskesmas ? `${recommendedPuskesmas.type} • ${recommendedPuskesmas.address}` : 'Pilih kecamatan untuk memunculkan rekomendasi.'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2"><label className="block text-sm font-semibold text-slate-700 mb-1">Alamat Lengkap</label><textarea required className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border min-h-[88px]" placeholder="Jl / blok / no rumah / RT RW" value={formData.addressLine} onChange={e => setFormData({...formData, addressLine: e.target.value})} /></div>
                <div><label className="block text-sm font-semibold text-slate-700 mb-1">Desa / Kelurahan</label><input type="text" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2.5 border" value={formData.addressVillage} onChange={e => setFormData({...formData, addressVillage: e.target.value})} placeholder="Contoh: Kalijati Timur" /></div>
                <div><label className="block text-sm font-semibold text-slate-700 mb-1">Kecamatan</label><select required className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2.5 border bg-white" value={formData.addressDistrict} onChange={e => setFormData({...formData, addressDistrict: e.target.value})}><option value="">Pilih kecamatan domisili</option>{districtOptions.map((district) => <option key={district} value={district}>{district}</option>)}</select></div>
                <div><label className="block text-sm font-semibold text-slate-700 mb-1">Kabupaten / Kota</label><input type="text" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2.5 border" value={formData.addressCity} onChange={e => setFormData({...formData, addressCity: e.target.value})} placeholder="Subang" /></div>
                <div><label className="block text-sm font-semibold text-slate-700 mb-1">Kode Pos</label><input type="text" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2.5 border" value={formData.addressPostalCode} onChange={e => setFormData({...formData, addressPostalCode: e.target.value})} placeholder="41271" /></div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div><label className="block text-sm font-semibold text-slate-700 mb-1">Tanggal Masuk (MRS)</label><input required type="date" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2 border bg-white" value={formData.mrsDate} onChange={e => setFormData({...formData, mrsDate: e.target.value})} /></div>
              <div><label className="block text-sm font-semibold text-slate-700 mb-1">Tanggal Keluar (KRS)</label><input required type="date" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2 border bg-white" value={formData.krsDate} onChange={e => setFormData({...formData, krsDate: e.target.value})} /></div>
              <div><label className="block text-sm font-semibold text-slate-700 mb-1">Lama Rawat</label><div className="flex items-center gap-2"><input type="number" readOnly className="w-20 rounded-lg border-slate-300 shadow-sm bg-slate-200 text-slate-600 font-bold p-2 border" value={formData.los} /> <span className="text-sm font-medium text-slate-600">Hari</span></div></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
              <div><label className="block text-sm font-semibold text-slate-700 mb-1">Ruangan / Unit Perawatan</label><input type="text" className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border focus:ring-blue-500" value={formData.roomUnit} onChange={e => setFormData({...formData, roomUnit: e.target.value})} placeholder="Cth: Interna 2B" /></div>
              <div><label className="block text-sm font-semibold text-slate-700 mb-1">Dokter Penanggung Jawab</label><input type="text" className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border focus:ring-blue-500" value={formData.doctorName} onChange={e => setFormData({...formData, doctorName: e.target.value})} placeholder="Nama dokter / DPJP" /></div>
            </div>
          </div>

          <RsClinicalSection
            formData={formData}
            setFormData={setFormData}
            applyDiagnosisProfile={applyDiagnosisProfile}
            laceLosScore={laceLosScore}
            laceAcuteAdmissionScore={laceAcuteAdmissionScore}
            laceComorbidityScore={laceComorbidityScore}
            laceEmergencyVisitScore={laceEmergencyVisitScore}
            selectedLaceAcuteAdmission={selectedLaceAcuteAdmission}
            selectedLaceComorbidity={selectedLaceComorbidity}
            selectedLaceEmergencyVisit={selectedLaceEmergencyVisit}
            laceAcuteAdmissionOptions={laceAcuteAdmissionOptions}
            laceComorbidityOptions={laceComorbidityOptions}
            laceEmergencyVisitOptions={laceEmergencyVisitOptions}
            laceScore={laceScore}
            riskPreview={riskPreview}
          />

          <RsDischargePlanSection
            formData={formData}
            setFormData={setFormData}
            meds={meds}
            updateMed={updateMed}
            removeMed={removeMed}
            addMed={addMed}
            recommendedPuskesmasOptions={recommendedPuskesmasOptions}
            subangPuskesmasDirectory={subangPuskesmasDirectory}
            selectedFollowUpFacility={selectedFollowUpFacility}
            recommendedPuskesmas={recommendedPuskesmas}
            routingQuality={routingQuality}
            selectedFacilityIsRecommended={selectedFacilityIsRecommended}
            warningOptions={warningOptions}
            warningSigns={warningSigns}
            handleWarningToggle={handleWarningToggle}
            dischargeChecklistOptions={dischargeChecklistOptions}
            educationChecklistOptions={educationChecklistOptions}
            handleChecklistToggle={handleChecklistToggle}
          />
          
          <div className="pt-6 border-t">
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg py-4 px-6 rounded-xl shadow-lg transition-transform active:scale-[0.99] flex justify-center items-center gap-2">
              <Activity className="w-5 h-5" />
              Proses Discharge, Cetak Resume, & Sinkronisasi ke Puskesmas
            </button>
          </div>
          </form>
        </div>

        <RsDischargeSidebar
          sidebarSections={sidebarSections}
          toggleSidebarSection={toggleSidebarSection}
          laceScore={laceScore}
          riskPreview={riskPreview}
          formData={formData}
          formatPatientAddress={formatPatientAddress}
          clinicalFlags={clinicalFlags}
          routingQuality={routingQuality}
          routingValidationItems={routingValidationItems}
          recommendedPuskesmasOptions={recommendedPuskesmasOptions}
          comorbiditiesPreview={comorbiditiesPreview}
          proceduresPreview={proceduresPreview}
          dischargeReadiness={dischargeReadiness}
          educationReadiness={educationReadiness}
          warningSigns={warningSigns}
          scrollToElement={scrollToElement}
          meds={meds}
          dischargeChecklistOptions={dischargeChecklistOptions}
          educationChecklistOptions={educationChecklistOptions}
          laceLosScore={laceLosScore}
          laceAcuteAdmissionScore={laceAcuteAdmissionScore}
          laceComorbidityScore={laceComorbidityScore}
          laceEmergencyVisitScore={laceEmergencyVisitScore}
        />
      </div>
      )}

      {rsSubmenu === 'list' && (
        <RsDischargeListSection
          rsListQuery={rsListQuery}
          setRsListQuery={setRsListQuery}
          rsListRiskFilter={rsListRiskFilter}
          setRsListRiskFilter={setRsListRiskFilter}
          rsFilteredPatients={rsFilteredPatients}
          getRsWorkflowStatus={getRsWorkflowStatus}
          workflowStatusOptions={workflowStatusOptions}
          handleWorkflowStatusChange={handleWorkflowStatusChange}
          handleWorkflowNoteChange={handleWorkflowNoteChange}
          workflowSaveState={workflowSaveState}
          setDischargedPatient={setDischargedPatient}
          setRsSubmenu={setRsSubmenu}
          onCreateDischargeFromPatient={openDischargeFormForPatient}
        />
      )}

      {rsSubmenu === 'referrals' && (
        <RsReferralQueueSection
          currentRsUnit={currentRsUnit}
          canRespondToReferrals={canRespondToReferrals}
          referralQueue={filteredRsReferralQueue}
          totalReferralQueue={rsReferralQueue.length}
          pendingReferralCount={rsPendingReferralResponses.length}
          acceptedReferralCount={rsAcceptedReferralResponses.length}
          overdueReferralCount={rsOverdueReferralResponses.length}
          dueSoonReferralCount={rsDueSoonReferralResponses.length}
          referralSearch={rsReferralSearch}
          setReferralSearch={setRsReferralSearch}
          referralStatusFilter={rsReferralStatusFilter}
          setReferralStatusFilter={setRsReferralStatusFilter}
          referralQueueState={referralQueueState}
          handleReferralQueueFieldChange={handleReferralQueueFieldChange}
          handleReferralQueueStatusUpdate={handleReferralQueueStatusUpdate}
          onOpenPatient={(patient) => setDischargedPatient(patient)}
        />
      )}

      {rsSubmenu === 'reports' && (
        <RsReportsSection
          printHeader={printHeader}
          rsReportRiskFilter={rsReportRiskFilter}
          setRsReportRiskFilter={setRsReportRiskFilter}
          rsReportWorkflowFilter={rsReportWorkflowFilter}
          setRsReportWorkflowFilter={setRsReportWorkflowFilter}
          rsReportFacilityFilter={rsReportFacilityFilter}
          setRsReportFacilityFilter={setRsReportFacilityFilter}
          rsReportPatients={rsReportPatients}
          rsReportFacilityOptions={rsReportFacilityOptions}
          rsReportRiskSummary={rsReportRiskSummary}
          rsReportPatientsByFacility={rsReportPatientsByFacility}
          getRsWorkflowStatus={getRsWorkflowStatus}
        />
      )}

      {rsSubmenu === 'settings' && (
        <RsSettingsSection
          currentUser={currentUser}
          profileSettings={profileSettings}
          setProfileSettings={setProfileSettings}
          handleProfileSettingsSubmit={handleProfileSettingsSubmit}
          settingsSavedMessage={settingsSavedMessage}
          isSavingProfile={isSavingProfile}
          setRsSubmenu={setRsSubmenu}
        />
      )}
    </div>
  );
}

// ============================================================================
// SPARKLINE CHART COMPONENT (SVG Mini-Graph)
// ============================================================================