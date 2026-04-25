import { Layers } from 'lucide-react';
import {
  laceAcuteAdmissionOptions,
  laceComorbidityOptions,
  laceEmergencyVisitOptions,
  subangPuskesmasDirectory,
  workflowIconMap,
  workflowStyleMap,
} from './constants';

export function normalizeDistrictKey(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function normalizeTextKey(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function tokenizeText(value) {
  return normalizeTextKey(value)
    .split(' ')
    .map((item) => item.trim())
    .filter((item) => item && item.length >= 4 && !['jalan', 'desa', 'kec', 'subang', 'raya'].includes(item));
}

export function buildPuskesmasMatchTokens(item) {
  return Array.from(new Set([
    ...tokenizeText(item.name),
    ...tokenizeText(item.address),
    ...tokenizeText(item.district),
  ]));
}

export function rankPuskesmasByRisk(items, riskLabel) {
  const preferredType = riskLabel === 'TINGGI' ? 'Rawat Inap' : 'Non Rawat Inap';
  return [...items].sort((left, right) => {
    const leftScore = left.type === preferredType ? 0 : 1;
    const rightScore = right.type === preferredType ? 0 : 1;
    return leftScore - rightScore || left.name.localeCompare(right.name);
  });
}

export function getRecommendedPuskesmasByDistrict(district, riskLabel, village = '', addressLine = '') {
  const normalizedDistrict = normalizeDistrictKey(district);
  if (!normalizedDistrict) {
    return [];
  }

  const locationTokens = Array.from(new Set([
    ...tokenizeText(village),
    ...tokenizeText(addressLine),
  ]));

  return rankPuskesmasByRisk(
    subangPuskesmasDirectory
      .filter((item) => normalizeDistrictKey(item.district) === normalizedDistrict)
      .map((item) => {
        const matchTokens = buildPuskesmasMatchTokens(item);
        const overlapScore = locationTokens.reduce((total, token) => total + (matchTokens.includes(token) ? 1 : 0), 0);
        return {
          ...item,
          overlapScore,
          matchReasons: locationTokens.filter((token) => matchTokens.includes(token)),
        };
      })
      .sort((left, right) => right.overlapScore - left.overlapScore || 0),
    riskLabel,
  );
}

export function findPuskesmasByName(name) {
  return subangPuskesmasDirectory.find((item) => item.name === name) || null;
}

export function formatPatientAddress(patient) {
  return [patient.addressLine, patient.addressVillage, patient.addressDistrict, patient.addressCity, patient.addressPostalCode].filter(Boolean).join(', ');
}

export function normalizeSyncLog(entry) {
  const source = entry.source || entry.from;
  const target = entry.target || entry.to;
  const level = entry.level || (entry.type === 'ALERT' ? 'warning' : entry.status === 'FAILED' ? 'error' : 'success');

  return {
    ...entry,
    source,
    target,
    level,
  };
}

export function getAlertActionMeta(alert) {
  const recipients = Array.isArray(alert?.recipients) ? alert.recipients.filter(Boolean) : [];

  if (alert?.actionType || alert?.recommendedAction || alert?.escalationTarget || recipients.length > 0) {
    return {
      actionType: alert.actionType || 'FOLLOW_UP',
      recommendedAction: alert.recommendedAction || 'Lakukan tindak lanjut klinis sesuai hasil evaluasi pasien.',
      escalationTarget: alert.escalationTarget || 'Monitoring Puskesmas',
      recipients,
    };
  }

  const message = String(alert?.message || '');

  if (/rujuk igd|rujuk segera ke rs|pertimbangkan rujuk/i.test(message)) {
    return {
      actionType: 'REFER_TO_HOSPITAL',
      recommendedAction: /hipertensi emergensi/i.test(message)
        ? 'Rujuk segera ke IGD/RS dan aktifkan respons emergensi keluarga.'
        : 'Rujuk segera ke RS untuk evaluasi lebih lanjut dan stabilisasi pasien.',
      escalationTarget: /igd/i.test(message) ? 'IGD/RS' : 'RS',
      recipients: ['Koordinator Puskesmas', 'Kader', 'Keluarga'],
    };
  }

  if (/telepon pasien/i.test(message)) {
    return {
      actionType: 'CALL_PATIENT',
      recommendedAction: 'Telepon pasien dan evaluasi kepatuhan obat, diet, dan jadwal kontrol.',
      escalationTarget: 'Monitoring Puskesmas',
      recipients: ['Kader'],
    };
  }

  if (/hipoglikemia/i.test(message)) {
    return {
      actionType: 'URGENT_SELF_CARE',
      recommendedAction: 'Instruksikan asupan manis segera dan siapkan rujukan bila gejala menetap.',
      escalationTarget: 'Kader/Keluarga',
      recipients: ['Kader', 'Keluarga'],
    };
  }

  if (/tidak minum obat/i.test(message)) {
    return {
      actionType: 'MEDICATION_COUNSELING',
      recommendedAction: 'Lakukan konseling kepatuhan obat dan pastikan obat tersedia di rumah.',
      escalationTarget: 'Monitoring Puskesmas',
      recipients: ['Kader'],
    };
  }

  return {
    actionType: 'FOLLOW_UP',
    recommendedAction: 'Lakukan tindak lanjut klinis sesuai hasil evaluasi pasien.',
    escalationTarget: 'Monitoring Puskesmas',
    recipients: [],
  };
}

export function buildAlertCardAction(alerts) {
  const actions = alerts.map((alert) => getAlertActionMeta(alert));
  const mergedRecipients = Array.from(new Set(actions.flatMap((action) => action.recipients || [])));
  const hasHospitalReferral = actions.some((action) => action.actionType === 'REFER_TO_HOSPITAL');
  const escalationTarget = hasHospitalReferral && actions.some((action) => action.escalationTarget === 'IGD/RS')
    ? 'IGD/RS'
    : actions.find((action) => action.actionType === 'REFER_TO_HOSPITAL')?.escalationTarget || actions[0]?.escalationTarget || 'Monitoring Puskesmas';

  if (hasHospitalReferral) {
    const emergencyCount = alerts.filter((alert) => alert.level === 'MERAH').length;
    return {
      actionType: 'REFER_TO_HOSPITAL',
      escalationTarget,
      recipients: mergedRecipients,
      recommendedAction: emergencyCount > 1
        ? `Pasien memiliki ${emergencyCount} alert emergensi aktif. Gunakan satu alur rujukan terpadu dan eskalasi segera.`
        : actions.find((action) => action.actionType === 'REFER_TO_HOSPITAL')?.recommendedAction || 'Rujuk pasien segera sesuai hasil evaluasi klinis.',
    };
  }

  return {
    actionType: actions[0]?.actionType || 'FOLLOW_UP',
    escalationTarget,
    recipients: mergedRecipients,
    recommendedAction: actions[0]?.recommendedAction || 'Lakukan tindak lanjut klinis sesuai hasil evaluasi pasien.',
  };
}

export function getOutreachDecisionSupport({ sys, dia, gds, gdp, cholesterol, symptoms = [] }) {
  const normalizedSymptoms = Array.isArray(symptoms) ? symptoms : [];

  if (sys >= 180 || dia >= 120) {
    return {
      level: 'MERAH',
      actionType: 'REFER_TO_HOSPITAL',
      title: 'Rujuk IGD segera',
      recommendedAction: 'Pasien memenuhi kriteria hipertensi emergensi. Rujuk ke IGD/RS segera.',
      escalationTarget: 'IGD/RS',
      recipients: ['Koordinator Puskesmas', 'Kader', 'Keluarga'],
    };
  }

  if (gds >= 300 || gdp > 200) {
    return {
      level: 'MERAH',
      actionType: 'REFER_TO_HOSPITAL',
      title: 'Rujuk ke RS segera',
      recommendedAction: 'Pasien memenuhi kriteria hiperglikemia berat. Siapkan rujukan RS segera.',
      escalationTarget: 'RS',
      recipients: ['Koordinator Puskesmas', 'Kader', 'Keluarga'],
    };
  }

  if (gds < 70 && gds > 0) {
    return {
      level: 'MERAH',
      actionType: 'URGENT_SELF_CARE',
      title: 'Tatalaksana hipoglikemia segera',
      recommendedAction: 'Instruksikan makan/minum manis segera dan nilai kebutuhan rujukan ulang.',
      escalationTarget: 'Kader/Keluarga',
      recipients: ['Kader', 'Keluarga'],
    };
  }

  if (cholesterol >= 240) {
    return {
      level: 'MERAH',
      actionType: 'FOLLOW_UP',
      title: 'Kolesterol sangat tinggi',
      recommendedAction: 'Jadwalkan evaluasi klinis prioritas, review diet, aktivitas, dan terapi lipid pasien.',
      escalationTarget: 'Monitoring Puskesmas/Poli',
      recipients: ['Koordinator Puskesmas', 'Kader'],
    };
  }

  if (sys >= 160 || dia >= 100) {
    return {
      level: 'KUNING',
      actionType: 'CALL_PATIENT',
      title: 'Tindak lanjut tekanan darah tinggi',
      recommendedAction: 'Pastikan pasien minum obat teratur dan jadwalkan evaluasi cepat.',
      escalationTarget: 'Monitoring Puskesmas',
      recipients: ['Kader'],
    };
  }

  if (gds >= 250 || gdp > 160) {
    return {
      level: 'KUNING',
      actionType: 'CALL_PATIENT',
      title: 'Tindak lanjut gula darah tinggi',
      recommendedAction: 'Telepon pasien dan evaluasi kepatuhan obat, diet, dan kontrol.',
      escalationTarget: 'Monitoring Puskesmas',
      recipients: ['Kader'],
    };
  }

  if (cholesterol >= 200) {
    return {
      level: 'KUNING',
      actionType: 'FOLLOW_UP',
      title: 'Kolesterol borderline',
      recommendedAction: 'Perkuat edukasi diet, aktivitas fisik, dan rencanakan evaluasi ulang kolesterol.',
      escalationTarget: 'Monitoring Puskesmas',
      recipients: ['Kader'],
    };
  }

  if (sys < 90 && normalizedSymptoms.some((symptom) => ['Pusing / pingsan', 'Pusing berputar/Pingsan'].includes(symptom))) {
    return {
      level: 'KUNING',
      actionType: 'FOLLOW_UP',
      title: 'Monitor hipotensi simptomatik',
      recommendedAction: 'Monitor ketat dan evaluasi dosis obat karena tekanan darah rendah dengan gejala.',
      escalationTarget: 'Monitoring Puskesmas',
      recipients: ['Kader'],
    };
  }

  return {
    level: 'HIJAU',
    actionType: 'FOLLOW_UP',
    title: 'Lanjutkan monitoring rutin',
    recommendedAction: 'Belum ada indikasi rujuk. Lanjutkan telemonitoring, edukasi, dan kontrol terjadwal.',
    escalationTarget: 'Monitoring Puskesmas',
    recipients: ['Kader'],
  };
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReferralLetterPrintHtml({ patient, alert, actionMeta, header, todayLabel }) {
  const destination = actionMeta.destination || {};
  const indicationList = Array.isArray(actionMeta.alertMessages) && actionMeta.alertMessages.length > 0
    ? actionMeta.alertMessages.map((message) => `<li>${escapeHtml(message)}</li>`).join('')
    : `<li>${escapeHtml(alert.message)}</li>`;
  const recipientList = actionMeta.recipients?.length
    ? actionMeta.recipients.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('')
    : '<span class="chip">Tim Puskesmas</span>';

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>Surat Rujukan - ${escapeHtml(patient.name)}</title>
    <style>
      body { font-family: Georgia, 'Times New Roman', serif; margin: 0; background: #f4f6f8; color: #0f172a; }
      .page { max-width: 900px; margin: 24px auto; background: #fff; padding: 40px 48px; box-sizing: border-box; }
      .header { border-bottom: 3px solid #0f766e; padding-bottom: 16px; margin-bottom: 28px; }
      .header h1 { margin: 0; font-size: 28px; letter-spacing: 0.04em; }
      .header p { margin: 6px 0 0; color: #475569; }
      .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 24px; margin: 24px 0; }
      .meta-box, .section { border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px 18px; }
      .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #64748b; font-weight: 700; }
      .value { margin-top: 6px; font-size: 15px; line-height: 1.5; }
      .section { margin-top: 18px; }
      .section h2 { margin: 0 0 12px; font-size: 16px; }
      .section p { margin: 8px 0; line-height: 1.6; }
      .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
      .chip { display: inline-block; margin: 6px 6px 0 0; padding: 6px 10px; border-radius: 999px; background: #ecfeff; border: 1px solid #a5f3fc; font-size: 12px; font-weight: 700; color: #155e75; }
      .alert { background: #fef2f2; border-color: #fecaca; }
      .signatures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 48px; margin-top: 40px; }
      .signature-box { padding-top: 32px; }
      .signature-line { border-bottom: 1px solid #334155; height: 48px; margin-bottom: 8px; }
      @media print {
        body { background: #fff; }
        .page { margin: 0; max-width: none; padding: 24px 28px; }
      }
    </style>
  </head>
  <body>
    <main class="page">
      <header class="header">
        <h1>${escapeHtml(header.unitName || 'Puskesmas')}</h1>
        <p>${escapeHtml(header.roleLabel || 'Koordinator Puskesmas')} - ${escapeHtml(header.officerName || 'Petugas')}</p>
        <p>Surat Rujukan Klinis / Eskalasi Kasus | Tanggal cetak: ${escapeHtml(todayLabel)}</p>
      </header>

      <section class="meta">
        <div class="meta-box">
          <div class="label">Pasien</div>
          <div class="value">${escapeHtml(patient.name)} (${escapeHtml(patient.age)} tahun)</div>
        </div>
        <div class="meta-box">
          <div class="label">NIK</div>
          <div class="value">${escapeHtml(patient.nik)}</div>
        </div>
        <div class="meta-box">
          <div class="label">Diagnosis</div>
          <div class="value">${escapeHtml(patient.diagnosis)}</div>
        </div>
        <div class="meta-box">
          <div class="label">Tujuan Eskalasi</div>
          <div class="value">${escapeHtml(actionMeta.escalationTarget || 'RS')}</div>
        </div>
        <div class="meta-box">
          <div class="label">RS Tujuan</div>
          <div class="value">${escapeHtml(destination.hospitalName || '-')}</div>
        </div>
        <div class="meta-box">
          <div class="label">Unit Tujuan</div>
          <div class="value">${escapeHtml(destination.unitName || '-')}</div>
        </div>
      </section>

      <section class="section alert">
        <h2>Indikasi Rujukan</h2>
        <ul>${indicationList}</ul>
        <p><strong>Rekomendasi tindakan:</strong> ${escapeHtml(actionMeta.recommendedAction)}</p>
      </section>

      <section class="section">
        <h2>Ringkasan Klinis</h2>
        <div class="grid">
          <div class="meta-box">
            <div class="label">Tekanan Darah</div>
            <div class="value">${escapeHtml(patient.sys)}/${escapeHtml(patient.dia)} mmHg</div>
          </div>
          <div class="meta-box">
            <div class="label">GDS</div>
            <div class="value">${escapeHtml(patient.gds)} mg/dL</div>
          </div>
          <div class="meta-box">
            <div class="label">Risiko</div>
            <div class="value">${escapeHtml(patient.risk)} | LACE ${escapeHtml(patient.laceScore ?? '-')}</div>
          </div>
        </div>
        <p><strong>Alamat:</strong> ${escapeHtml(formatPatientAddress(patient) || '-')}</p>
        <p><strong>Pendamping:</strong> ${escapeHtml(patient.caregiverName || '-')} (${escapeHtml(patient.caregiverPhone || '-')})</p>
        <p><strong>Moda transport:</strong> ${escapeHtml(destination.transportPlan || patient.transportPlan || '-')}</p>
        <p><strong>Kontak tujuan:</strong> ${escapeHtml(destination.contactNumber || '-')}</p>
      </section>

      <section class="section">
        <h2>Distribusi Notifikasi</h2>
        <div>${recipientList}</div>
      </section>

      <section class="signatures">
        <div class="signature-box">
          <div class="signature-line"></div>
          <div><strong>Petugas Puskesmas</strong></div>
          <div>${escapeHtml(header.officerName || 'Petugas')}</div>
        </div>
        <div class="signature-box">
          <div class="signature-line"></div>
          <div><strong>Penerima / Keluarga</strong></div>
          <div>........................................</div>
        </div>
      </section>
    </main>
  </body>
</html>`;
}

export function hydrateWorkflowSteps(steps) {
  return (steps || []).map((step) => ({
    ...step,
    icon: workflowIconMap[step.iconKey] || workflowStyleMap[step.id]?.icon || Layers,
    color: step.color || workflowStyleMap[step.id]?.color || 'blue',
  }));
}

export function getLaceLosScore(lengthOfStay) {
  if (lengthOfStay === '' || lengthOfStay === null || typeof lengthOfStay === 'undefined') {
    return null;
  }

  const los = Number(lengthOfStay);

  if (!Number.isFinite(los)) {
    return null;
  }

  if (los < 1) {
    return 0;
  }

  if (los === 1) {
    return 1;
  }

  if (los === 2) {
    return 2;
  }

  if (los === 3) {
    return 3;
  }

  if (los <= 6) {
    return 4;
  }

  if (los <= 13) {
    return 5;
  }

  return 6;
}

export function getLaceRiskLabel(score) {
  if (score === null || score === '' || typeof score === 'undefined') {
    return '-';
  }

  if (score >= 10) {
    return 'TINGGI';
  }

  if (score >= 5) {
    return 'SEDANG';
  }

  return 'RENDAH';
}

export function getLaceAcuteAdmissionLabel(points) {
  return laceAcuteAdmissionOptions.find((option) => option.points === points)?.label || '-';
}

export function getLaceComorbidityLabel(points) {
  return laceComorbidityOptions.find((option) => option.points === points)?.label || '-';
}

export function getLaceEmergencyVisitLabel(points) {
  return laceEmergencyVisitOptions.find((option) => option.points === points)?.label || '-';
}

export function getLaceLosRangeLabel(lengthOfStay) {
  const los = Number(lengthOfStay);

  if (!Number.isFinite(los)) {
    return '-';
  }

  if (los < 1) {
    return 'Kurang dari 1 hari';
  }

  if (los === 1) {
    return '1 hari';
  }

  if (los === 2) {
    return '2 hari';
  }

  if (los === 3) {
    return '3 hari';
  }

  if (los <= 6) {
    return '4-6 hari';
  }

  if (los <= 13) {
    return '7-13 hari';
  }

  return '14 hari atau lebih';
}

export function getPatientLaceComponent(patient, component) {
  const value = patient?.laceComponents?.[component];
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

export function getPatientLaceSummary(patient) {
  return `L${getPatientLaceComponent(patient, 'los')}/A${getPatientLaceComponent(patient, 'acuteAdmission')}/C${getPatientLaceComponent(patient, 'comorbidity')}/E${getPatientLaceComponent(patient, 'emergencyVisits')}`;
}

export function getLaceFilterLabel(value) {
  const labels = {
    ALL: 'Semua komponen',
    ACUTE: 'A >= 3 admission akut',
    COMPLEX: 'C >= 3 komorbid kompleks',
    FREQUENT_ED: 'E >= 2 kunjungan IGD',
    LONG_STAY: 'L >= 5 lama rawat panjang',
  };

  return labels[value] || labels.ALL;
}