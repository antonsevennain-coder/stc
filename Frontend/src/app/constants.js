import {
  Activity,
  Home,
  Layers,
  RefreshCw,
  Smartphone,
  Stethoscope,
} from 'lucide-react';

export const workflowIconMap = {
  Stethoscope,
  RefreshCw,
  Activity,
  Home,
  Smartphone,
  Layers,
};

export const workflowStyleMap = {
  1: { icon: Stethoscope, color: 'blue' },
  2: { icon: RefreshCw, color: 'purple' },
  3: { icon: Activity, color: 'teal' },
  4: { icon: Home, color: 'emerald' },
  5: { icon: Smartphone, color: 'indigo' },
  6: { icon: Layers, color: 'rose' },
};

export const subangPuskesmasDirectory = [
  { name: 'Puskesmas Subang Kota', type: 'Rawat Inap', district: 'Subang', address: 'Jl. KS Tubun No. 3, Karanganyar, Kecamatan Subang, Kabupaten Subang, Jawa Barat 41211' },
  { name: 'PUSKESMAS SERANGPANJANG', type: 'Non Rawat Inap', district: 'Serangpanjang', address: 'JL. Raya Serangpanjang RT 18 RW 09 Desa Cijengkol Kec. Serangpanjang Kab. Subang, 41288' },
  { name: 'PUSKESMAS SAGALAHERANG', type: 'Rawat Inap', district: 'Sagalaherang', address: 'Jl. Alun-alun Timur No. 1, Kec. Sagalaherang' },
  { name: 'PUSKESMAS JALAN CAGAK', type: 'Rawat Inap', district: 'Jalancagak', address: 'Jl. Raya Jalan Cagak No. 22, Kec. Jalancagak' },
  { name: 'PUSKESMAS PALASARI', type: 'Non Rawat Inap', district: 'Ciater', address: 'Jl. Raya Palasari No. 41, Kec. Ciater, Subang 41281' },
  { name: 'PUSKESMAS KASOMALANG', type: 'Rawat Inap', district: 'Kasomalang', address: 'Jl. Kasomalang Wetan, Kec. Kasomalang' },
  { name: 'PUSKESMAS CISALAK', type: 'Rawat Inap', district: 'Cisalak', address: 'Jl. Raya Alun-alun Utara, Kec. Cisalak' },
  { name: 'PUSKESMAS TANJUNGSIANG', type: 'Rawat Inap', district: 'Tanjungsiang', address: 'Jl. Raya Tanjung Siang No. 43, Kec. Tanjungsiang' },
  { name: 'PUSKESMAS TANJUNGWANGI', type: 'Non Rawat Inap', district: 'Cijambe', address: 'Jl. Raya Tanjungwangi-Subang Km. 5, Kec. Cijambe' },
  { name: 'PUSKESMAS CIRANGKONG', type: 'Non Rawat Inap', district: 'Cijambe', address: 'Jl. Lempar Cirangkong Km. 8, Kec. Cijambe' },
  { name: 'PUSKESMAS CIPUNAGARA', type: 'Rawat Inap', district: 'Cipunagara', address: 'Jl. Cipunagara Desa Tanjung Cipunagara' },
  { name: 'PUSKESMAS CIBOGO', type: 'Rawat Inap', district: 'Cibogo', address: 'Jl. Raya Cinangsi No. 53 Cibogo Subang' },
  { name: 'PUSKESMAS SUKARAHAYU', type: 'Rawat Inap', district: 'Subang', address: 'Jl. Apel Raya No. 43 Perumnas Subang' },
  { name: 'PUSKESMAS KALIJATI', type: 'Rawat Inap', district: 'Kalijati', address: 'Jl. Raya Kalijati Ds. Kalijati Timur No. 64, Kec. Kalijati' },
  { name: 'PUSKESMAS RAWALELE', type: 'Rawat Inap', district: 'Dawuan', address: 'Jl. Raya Subang Dawuan KM 5 Desa Rawalele, Kec. Dawuan' },
  { name: 'PUSKESMAS CIPEUNDEUY', type: 'Rawat Inap', district: 'Cipeundeuy', address: 'Jl. Cipeundeuy RT.09/03, Kec. Cipeundeuy' },
  { name: 'PUSKESMAS PABUARAN', type: 'Rawat Inap', district: 'Pabuaran', address: 'Jl. Pasar Senen No. 30, Kec. Pabuaran' },
  { name: 'PUSKESMAS PRINGKASAP', type: 'Non Rawat Inap', district: 'Pabuaran', address: 'Jl. Sukawera No. 86 Ds. Pringkasap, Kec. Pabuaran' },
  { name: 'PUSKESMAS RANCABANGO', type: 'Non Rawat Inap', district: 'Patokbeusi', address: 'Jl. Raya Purwadadi-Sukamandi Desa Rancabango, Kec. Patokbeusi' },
  { name: 'PUSKESMAS PATOKBEUSI', type: 'Rawat Inap', district: 'Patokbeusi', address: 'Jl. Pantura Ciberes, Kec. Patokbeusi' },
  { name: 'PUSKESMAS PURWADADI', type: 'Rawat Inap', district: 'Purwadadi', address: 'Jl. Raya Pasirbungur, Kec. Purwadadi' },
  { name: 'PUSKESMAS CIKAUM', type: 'Rawat Inap', district: 'Cikaum', address: 'Jl. Tarum Timur No. 150 Desa Tanjungsari Barat, Kec. Cikaum' },
  { name: 'PUSKESMAS PAGADEN', type: 'Rawat Inap', district: 'Pagaden', address: 'Jl. Raya Kamarung RT/RW 37/10 Desa Kamarung, Kec. Pagaden' },
  { name: 'PUSKESMAS PEGADEN BARAT', type: 'Rawat Inap', district: 'Pagaden Barat', address: 'Jl. Bendungan Desa Bendungan, Pagaden Barat' },
  { name: 'PUSKESMAS GUNUNGSEMBUNG', type: 'Non Rawat Inap', district: 'Pagaden', address: 'Jl. Raya Pagaden Baru Km. 8, Kec. Pagaden' },
  { name: 'PUSKESMAS COMPRENG', type: 'Non Rawat Inap', district: 'Compreng', address: 'Jl. Raya Compreng, Kec. Compreng' },
  { name: 'PUSKESMAS JATIREJA', type: 'Non Rawat Inap', district: 'Compreng', address: 'Jl. Jatireja-Compreng No. 123, Kec. Compreng' },
  { name: 'PUSKESMAS BINONG', type: 'Rawat Inap', district: 'Binong', address: 'Jl. Raya Binong No. 73, Kec. Binong' },
  { name: 'PUSKESMAS TAMBAK DAHAN', type: 'Non Rawat Inap', district: 'Tambakdahan', address: 'Jl. Tambakdahan No. 07 RT.01/RW.02, Kec. Tambakdahan' },
  { name: 'PUSKESMAS CIKALAPA', type: 'Non Rawat Inap', district: 'Subang', address: 'Jl. P. Kalimantan No. 39, Kec. Subang' },
  { name: 'PUSKESMAS MARIUK', type: 'Non Rawat Inap', district: 'Tambakdahan', address: 'Jalan Warungcendol Dalam RT.01 RW.01 Ds. Mariuk, Kec. Tambakdahan' },
  { name: 'PUSKESMAS MANDALA WANGI', type: 'Non Rawat Inap', district: 'Sukasari', address: 'Jl. Raya Mandala Km. 11, Kec. Sukasari' },
  { name: 'PUSKESMAS CIASEM', type: 'Rawat Inap', district: 'Ciasem', address: 'Jl. A. Yani No. 63, Kec. Ciasem' },
  { name: 'PUSKESMAS JATIBARU', type: 'Non Rawat Inap', district: 'Ciasem', address: 'Jl. Desa Jati Baru No. 1, Kec. Ciasem' },
  { name: 'PUSKESMAS PAMANUKAN', type: 'Rawat Inap', district: 'Pamanukan', address: 'Jl. ION Martasasmita No. 30 Pamanukan' },
  { name: 'PUSKESMAS BATANGSARI', type: 'Non Rawat Inap', district: 'Sukasari', address: 'Jl. Raya Pantura Dusun Bugel RT 19 RW 05 Desa Sukasari, Kec. Sukasari' },
  { name: 'PUSKESMAS PUSAKA NAGARA', type: 'Rawat Inap', district: 'Pusakanagara', address: 'Jl. Raya Pusakanagara, Kec. Pusakanagara' },
  { name: 'PUSKESMAS KARANGANYAR', type: 'Rawat Inap', district: 'Pusakajaya', address: 'Jl. Karanganyar No. 3, Kec. Pusakajaya' },
  { name: 'PUSKESMAS LEGONKULON', type: 'Rawat Inap', district: 'Legonkulon', address: 'Jl. Pangarengan No. 76, Kec. Legonkulon' },
  { name: 'PUSKESMAS BLANAKAN', type: 'Rawat Inap', district: 'Blanakan', address: 'Jl. Blanakan Desa Tanjungbaru, Kec. Blanakan' },
  { name: 'PUSKESMAS CILAMAYA GIRANG', type: 'Rawat Inap', district: 'Blanakan', address: 'Jl. Talun Pare, Kec. Blanakan' },
];

export const subangReferralHospitals = [
  {
    code: '3213010',
    name: 'RSUD Kabupaten Subang',
    type: 'RSUD',
    hospitalClass: 'B',
    district: 'Subang',
    unit: 'IGD / Penyakit Dalam',
    phone: '(0260) 411421',
    address: 'Jl. Brigjen Katamso No. 37, Kelurahan Dangdeur, Kecamatan Subang, Kabupaten Subang, Jawa Barat 41211',
  },
  {
    code: '3213062',
    name: 'RS Hamori',
    type: 'RSU',
    hospitalClass: 'C',
    district: 'Pagaden',
    unit: 'IGD Umum',
    phone: '0260-4250 888 / 0811-1112-1705',
    address: 'Jl. Raya Sembung Pagaden, Desa Jabong, Kecamatan Pagaden, Kabupaten Subang, Jawa Barat 41251',
  },
  {
    code: '3213048',
    name: 'RS Karisma',
    type: 'RSU',
    hospitalClass: 'D',
    district: 'Pamanukan',
    unit: 'IGD / Rawat Inap',
    phone: '(0260) 550911 / 0813-2415-4577',
    address: 'Jl. Warung Cendol, RT 010/RW 004, Desa Rancasari, Kecamatan Pamanukan, Kabupaten Subang, Jawa Barat 41254',
  },
  {
    code: '3213061',
    name: 'RS Rayhan',
    type: 'RSU',
    hospitalClass: 'C',
    district: 'Cipeundeuy',
    unit: 'IGD / Rawat Inap',
    phone: '0811-2233-712',
    address: 'Jl. Raya Sadang - Subang KM 17, Desa Wantilan, Kecamatan Cipeundeuy, Kabupaten Subang, Jawa Barat 41272',
  },
  {
    code: '3213044',
    name: 'RS Umum Mutiara Hati',
    type: 'RSU',
    hospitalClass: 'C',
    district: 'Pagaden',
    unit: 'IGD / Rawat Inap',
    phone: '(0260) 451828 / 0821-3083-6931',
    address: 'Jl. Raya Subang - Pagaden KM 13, Desa Sukamulya, Kecamatan Pagaden, Kabupaten Subang, Jawa Barat 41252',
  },
  {
    code: '3213045',
    name: 'RS Umum Pamanukan Medical Center',
    type: 'RSU',
    hospitalClass: 'C',
    district: 'Pamanukan',
    unit: 'IGD / Interna',
    phone: '0822-2033-3534',
    address: 'Jl. Raya Rancasari KM 4.35, RT 010/RW 004, Desa Rancasari, Kecamatan Pamanukan, Kabupaten Subang, Jawa Barat 41254',
  },
  {
    code: '3213049',
    name: 'RS Khusus Ibu dan Anak Grha Mutiara',
    type: 'RSIA',
    hospitalClass: 'C',
    district: 'Subang',
    unit: 'IGD / Kebidanan / Anak',
    phone: '0812-9156-9260',
    address: 'Jl. Brigjen Katamso No. 4, Kampung Sukawening, RT 062/RW 020, Kelurahan Cigadung, Kecamatan Subang, Jawa Barat 41212',
  },
  {
    code: '3213021',
    name: 'RS Umum PTPN VIII',
    type: 'RSU',
    hospitalClass: 'D',
    district: 'Subang',
    unit: 'IGD / Rawat Inap',
    phone: '(0260) 420406 / 0851-5732-8287',
    address: 'Jl. Otto Iskandardinata No. 1, Kelurahan Karanganyar, Kecamatan Subang, Kabupaten Subang, Jawa Barat 41211',
  },
  {
    code: '3213336',
    name: 'RS Mitra Plumbon Subang',
    type: 'RSU',
    hospitalClass: 'D',
    district: 'Subang',
    unit: 'IGD / Rawat Inap',
    phone: '(0260) 5579000',
    address: 'Jl. Otto Iskandardinata, Sukamelang, Kecamatan Subang, Kabupaten Subang, Jawa Barat 41211',
  },
];

export const subangPuskesmasInstitutionOptions = Array.from(
  new Set(subangPuskesmasDirectory.map((entry) => entry.name).filter(Boolean)),
).sort((left, right) => left.localeCompare(right, 'id-ID'));

export const subangHospitalInstitutionOptions = Array.from(
  new Set(subangReferralHospitals.map((entry) => entry.name).filter(Boolean)),
).sort((left, right) => left.localeCompare(right, 'id-ID'));

export const roleTabAccess = {
  superadmin: ['RS', 'PUSKESMAS', 'KADER', 'PASIEN', 'WORKFLOW', 'ADMIN'],
  admin: ['WORKFLOW', 'ADMIN'],
  rs: ['RS'],
  puskesmas: ['PUSKESMAS'],
  kader: ['KADER'],
  pasien: ['PASIEN'],
};

export const laceAcuteAdmissionOptions = [
  {
    value: '3',
    points: 3,
    label: 'Rawat Inap (Akut/Darurat)',
    description: 'Pasien dirawat karena kondisi akut, gawat, atau masuk melalui layanan darurat.',
  },
  {
    value: '0',
    points: 0,
    label: 'Observasi / Terencana',
    description: 'Rawat inap observasi, tindakan elektif, atau perawatan terencana.',
  },
];

export const laceComorbidityOptions = [
  {
    value: '0',
    points: 0,
    label: 'Tidak ada riwayat komorbid bermakna',
    description: 'Tidak ada riwayat penyakit penyerta yang masuk komponen LACE.',
  },
  {
    value: '1',
    points: 1,
    label: 'DM tanpa komplikasi / stroke / MI / PVD / tukak lambung',
    description: 'Diabetes tanpa komplikasi, stroke (CVA), riwayat MI, penyakit pembuluh darah perifer, atau tukak lambung.',
  },
  {
    value: '2',
    points: 2,
    label: 'Penyakit hati ringan / DM dengan kerusakan organ / CHF / PPOK / kanker / CKD sedang-berat',
    description: 'Termasuk penyakit hati ringan, diabetes dengan kerusakan organ, gagal jantung kronis, PPOK, kanker, leukemia, limfoma, tumor, atau penyakit ginjal sedang-berat.',
  },
  {
    value: '3',
    points: 3,
    label: 'Demensia / penyakit jaringan ikat / autoimun',
    description: 'Gunakan bila pasien memiliki demensia atau penyakit jaringan ikat/autoimun.',
  },
  {
    value: '4',
    points: 4,
    label: 'Penyakit hati sedang-berat / HIV',
    description: 'Contoh: sirosis hati, kanker hati, atau infeksi HIV.',
  },
  {
    value: '6',
    points: 6,
    label: 'Kanker metastatik',
    description: 'Gunakan bila kanker sudah menyebar/metastatik.',
  },
];

export const laceEmergencyVisitOptions = [
  { value: '0', points: 0, label: '0 kunjungan IGD', description: 'Tidak ada kunjungan IGD dalam 6 bulan terakhir.' },
  { value: '1', points: 1, label: '1 kunjungan IGD', description: 'Satu kali kunjungan IGD dalam 6 bulan terakhir.' },
  { value: '2', points: 2, label: '2 kunjungan IGD', description: 'Dua kali kunjungan IGD dalam 6 bulan terakhir.' },
  { value: '3', points: 3, label: '3 kunjungan IGD', description: 'Tiga kali kunjungan IGD dalam 6 bulan terakhir.' },
  { value: '4', points: 4, label: '4 kunjungan IGD atau lebih', description: 'Empat kali atau lebih kunjungan IGD dalam 6 bulan terakhir.' },
];