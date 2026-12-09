// Konfigurasi aturan bisnis yang dipakai di seluruh aplikasi.
// Ubah nilai di sini jika kebijakan sekolah berubah.

/** Dokumen yang wajib ada dan terverifikasi sebelum pengajuan bisa direkomendasikan. */
export const REQUIRED_DOCUMENTS = ["SKTM", "KK", "RAPOR"] as const;
export type DocType = (typeof REQUIRED_DOCUMENTS)[number];

export const DOCUMENT_LABELS: Record<DocType, string> = {
  SKTM: "Surat Keterangan Tidak Mampu (SKTM)",
  KK: "Kartu Keluarga",
  RAPOR: "Rapor terakhir",
};

/** Batas skor (0-100) agar pengajuan disarankan untuk survei rumah. */
export const PASS_SCORE = 60;

export const STATUS_LABELS: Record<string, string> = {
  DIAJUKAN: "Diajukan",
  SURVEI: "Menunggu survei rumah",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
};

export const SPECIAL_STATUS_LABELS: Record<string, string> = {
  YATIM: "Yatim",
  PIATU: "Piatu",
  YATIM_PIATU: "Yatim piatu",
  DISABILITAS: "Disabilitas",
  ORANG_TUA_SAKIT: "Orang tua sakit",
};

export const HOUSING_LABELS: Record<string, string> = {
  TIDAK_LAYAK: "Tidak layak huni",
  SEDERHANA: "Sederhana / semi-permanen",
  LAYAK: "Layak huni",
};

export const VEHICLE_LABELS: Record<string, string> = {
  TANPA_KENDARAAN: "Tidak punya kendaraan",
  MOTOR: "Hanya motor",
  MOBIL: "Punya mobil",
};
