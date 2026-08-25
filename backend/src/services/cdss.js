// Kosakata gejala harus sama persis dengan Frontend/src/app/clinicalSymptoms.js.
// Pencocokan dilakukan string-to-string, jadi selisih penulisan sekecil apa pun
// membuat laporan gejala dari aplikasi tidak pernah memicu aturan di bawah.
const severeSymptoms = [
  'Nyeri dada',
  'Sesak napas',
  'Pusing berputar/Pingsan',
  'Luka tidak sembuh',
  'Penglihatan kabur mendadak',
  'Kesemutan parah/lumpuh',
];

// Gejala penyerta untuk aturan hipotensi simptomatik (sistolik di bawah 90).
const hypotensionSymptoms = ['Pusing berputar/Pingsan', 'Lemas/lelah berlebihan'];

function createAlert(patient, level, message, source, offset = 0, metadata = {}) {
  return {
    id: Date.now() + offset,
    patientId: patient.id,
    patientName: patient.name,
    level,
    message,
    source,
    actionType: metadata.actionType || 'FOLLOW_UP',
    recommendedAction: metadata.recommendedAction || 'Tindak lanjut klinis sesuai hasil evaluasi',
    escalationTarget: metadata.escalationTarget || '',
    recipients: Array.isArray(metadata.recipients) ? metadata.recipients : [],
    timestamp: new Date().toLocaleString('id-ID', {
      dateStyle: 'short',
      timeStyle: 'short',
    }),
    status: 'OPEN',
  };
}

export function evaluateHealthData(patient, data, source) {
  const alerts = [];
  const fastingGlucose = Number(data.gdp ?? data.fastingGlucose ?? 0);
  const cholesterol = Number(data.cholesterol ?? 0);

  const pushAlert = (level, message, offset, metadata) => {
    alerts.push(createAlert(patient, level, message, source, offset, metadata));
  };

  if (data.sys >= 180 || data.dia >= 120) {
    pushAlert(
      'MERAH',
      `EMERGENCY: Hipertensi Emergensi (TD ${data.sys}/${data.dia}) - Rujuk IGD Segera`,
      1,
      {
        actionType: 'REFER_TO_HOSPITAL',
        recommendedAction: 'Rujuk segera ke IGD/RS dan aktifkan respons emergensi keluarga.',
        escalationTarget: 'IGD/RS',
        recipients: ['Koordinator Puskesmas', 'Kader', 'Keluarga'],
      },
    );
  } else if (data.sys >= 160 || data.dia >= 100) {
    pushAlert(
      'KUNING',
      `WASPADA: Tekanan Darah Tinggi (TD ${data.sys}/${data.dia}) - Pastikan Minum Obat Teratur`,
      2,
      {
        actionType: 'CALL_PATIENT',
        recommendedAction: 'Telepon pasien, pastikan obat diminum teratur, dan evaluasi kepatuhan.',
        escalationTarget: 'Monitoring Puskesmas',
        recipients: ['Kader'],
      },
    );
  } else if (
    data.sys < 90 &&
    data.symptoms?.some((symptom) => hypotensionSymptoms.includes(symptom))
  ) {
    pushAlert(
      'KUNING',
      `WASPADA: Hipotensi Simptomatik (TD ${data.sys}/${data.dia} + Pusing) - Evaluasi Dosis Obat`,
      3,
      {
        actionType: 'FOLLOW_UP',
        recommendedAction: 'Monitor ketat, evaluasi dosis obat, dan nilai ulang gejala pasien.',
        escalationTarget: 'Monitoring Puskesmas',
        recipients: ['Kader'],
      },
    );
  }

  if (data.gds >= 300 || fastingGlucose > 200) {
    const glucoseLabel = data.gds >= 300
      ? `GDS ${data.gds}`
      : `GDP ${fastingGlucose}`;
    pushAlert(
      'MERAH',
      `EMERGENCY: Hiperglikemia Berat (${glucoseLabel}) - Rujuk Segera ke RS`,
      4,
      {
        actionType: 'REFER_TO_HOSPITAL',
        recommendedAction: 'Rujuk segera ke RS untuk evaluasi hiperglikemia berat dan stabilisasi.',
        escalationTarget: 'RS',
        recipients: ['Koordinator Puskesmas', 'Kader', 'Keluarga'],
      },
    );
  } else if (data.gds >= 250 || fastingGlucose > 160) {
    const glucoseLabel = data.gds >= 250
      ? `GDS ${data.gds}`
      : `GDP ${fastingGlucose}`;
    pushAlert(
      'KUNING',
      `WASPADA: Gula Darah Tinggi (${glucoseLabel}) - Telepon Pasien & Evaluasi Kepatuhan`,
      5,
      {
        actionType: 'CALL_PATIENT',
        recommendedAction: 'Telepon pasien dan evaluasi kepatuhan diet, obat, serta kontrol lanjutan.',
        escalationTarget: 'Monitoring Puskesmas',
        recipients: ['Kader'],
      },
    );
  } else if (data.gds < 70 && data.gds > 0) {
    pushAlert(
      'MERAH',
      `EMERGENCY: Hipoglikemia (GDS ${data.gds}) - Instruksikan Makan/Minum Manis Segera`,
      6,
      {
        actionType: 'URGENT_SELF_CARE',
        recommendedAction: 'Instruksikan asupan manis segera dan siapkan rujukan bila gejala menetap.',
        escalationTarget: 'Kader/Keluarga',
        recipients: ['Kader', 'Keluarga'],
      },
    );
  }

  if (cholesterol >= 240) {
    pushAlert(
      'MERAH',
      `WASPADA: Kolesterol Tinggi (Kolesterol ${cholesterol} mg/dL) - Perlu evaluasi klinis prioritas`,
      6.5,
      {
        actionType: 'FOLLOW_UP',
        recommendedAction: 'Jadwalkan evaluasi klinis prioritas, review diet dan terapi lipid, serta pertimbangkan pemeriksaan ulang.',
        escalationTarget: 'Monitoring Puskesmas/Poli',
        recipients: ['Koordinator Puskesmas', 'Kader'],
      },
    );
  } else if (cholesterol >= 200) {
    pushAlert(
      'KUNING',
      `WASPADA: Kolesterol Borderline (Kolesterol ${cholesterol} mg/dL) - Perkuat edukasi dan tindak lanjut`,
      6.6,
      {
        actionType: 'FOLLOW_UP',
        recommendedAction: 'Perkuat edukasi diet, aktivitas, dan rencanakan evaluasi ulang kolesterol pada kunjungan berikutnya.',
        escalationTarget: 'Monitoring Puskesmas',
        recipients: ['Kader'],
      },
    );
  }

  const personalizedWarningSigns = Array.isArray(patient.warningSigns) ? patient.warningSigns : [];
  const reportedSevere =
    data.symptoms?.filter((symptom) => severeSymptoms.includes(symptom) || personalizedWarningSigns.includes(symptom)) || [];
  if (reportedSevere.length > 0) {
    pushAlert(
      'MERAH',
      `WASPADA KOMPLIKASI: Gejala dilaporkan (${reportedSevere.join(', ')}) - Pertimbangkan Rujuk`,
      7,
      {
        actionType: 'REFER_TO_HOSPITAL',
        recommendedAction: 'Pertimbangkan rujukan ke RS bila gejala berat terkonfirmasi saat asesmen.',
        escalationTarget: 'RS/IGD',
        recipients: ['Koordinator Puskesmas', 'Kader', 'Keluarga'],
      },
    );
  }

  if (data.adherence === 'Tidak') {
    pushAlert(
      'KUNING',
      `KEPATUHAN: Pasien tidak minum obat. Alasan: ${data.nonAdherenceReason || 'Tidak diketahui'}`,
      8,
      {
        actionType: 'MEDICATION_COUNSELING',
        recommendedAction: 'Lakukan konseling kepatuhan obat dan pastikan ketersediaan obat di rumah.',
        escalationTarget: 'Monitoring Puskesmas',
        recipients: ['Kader'],
      },
    );
  }

  return alerts;
}