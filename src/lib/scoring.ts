import { PASS_SCORE } from "./config";

// ---------------------------------------------------------------------------
// Penilaian awal (asesor) — skala 0-100
//   Penghasilan orang tua   : maks 40
//   Jumlah tanggungan       : maks 25 (5 poin per tanggungan, maks 5 tanggungan)
//   Kondisi khusus          : maks 15 (yatim/piatu/disabilitas/orang tua sakit)
//   SKTM terverifikasi      : maks 20
// ---------------------------------------------------------------------------

export function incomeScore(income: number): number {
  if (income <= 1_000_000) return 40;
  if (income <= 2_000_000) return 30;
  if (income <= 3_500_000) return 15;
  return 0;
}

export function dependentsScore(dependents: number): number {
  const capped = Math.min(Math.max(Math.floor(dependents), 0), 5);
  return capped * 5;
}

export function specialScore(specialStatus: string | null): number {
  return specialStatus ? 15 : 0;
}

export type PreScoreInput = {
  parentIncome: number;
  dependents: number;
  specialStatus: string | null;
  sktmVerified: boolean;
  requiredDocsComplete: boolean;
};

export type PreScoreResult = {
  scoreIncome: number;
  scoreDependents: number;
  scoreSpecial: number;
  scoreSktm: number;
  total: number;
  /** true jika dokumen lengkap DAN skor memenuhi PASS_SCORE. Hanya saran; keputusan tetap di asesor. */
  suggested: boolean;
};

export function computePreScore(input: PreScoreInput): PreScoreResult {
  const scoreIncome = incomeScore(input.parentIncome);
  const scoreDependents = dependentsScore(input.dependents);
  const scoreSpecial = specialScore(input.specialStatus);
  const scoreSktm = input.sktmVerified ? 20 : 0;
  const total = scoreIncome + scoreDependents + scoreSpecial + scoreSktm;

  return {
    scoreIncome,
    scoreDependents,
    scoreSpecial,
    scoreSktm,
    total,
    suggested: input.requiredDocsComplete && total >= PASS_SCORE,
  };
}

// ---------------------------------------------------------------------------
// Survei rumah — skala 0-100
//   Kondisi rumah   : maks 50
//   Kepemilikan kendaraan : maks 30
//   Penilaian surveyor (1-5) : maks 20 (rating x 4)
// ---------------------------------------------------------------------------

const HOUSING_POINTS: Record<string, number> = { TIDAK_LAYAK: 50, SEDERHANA: 30, LAYAK: 10 };
const VEHICLE_POINTS: Record<string, number> = { TANPA_KENDARAAN: 30, MOTOR: 15, MOBIL: 0 };

export type SurveyInput = {
  housing: string;
  vehicle: string;
  surveyorRating: number;
};

export type SurveyResult = {
  scoreHousing: number;
  scoreVehicle: number;
  scoreSurveyor: number;
  total: number;
};

export function computeSurveyScore(input: SurveyInput): SurveyResult {
  const scoreHousing = HOUSING_POINTS[input.housing] ?? 0;
  const scoreVehicle = VEHICLE_POINTS[input.vehicle] ?? 0;
  const rating = Math.min(Math.max(Math.round(input.surveyorRating), 1), 5);
  const scoreSurveyor = rating * 4;
  return {
    scoreHousing,
    scoreVehicle,
    scoreSurveyor,
    total: scoreHousing + scoreVehicle + scoreSurveyor,
  };
}

// ---------------------------------------------------------------------------
// Keputusan akhir: rata-rata skor awal & survei.
// Disetujui jika surveyor menyatakan LAYAK dan skor gabungan >= PASS_SCORE.
// ---------------------------------------------------------------------------

export type FinalResult = {
  combined: number;
  approved: boolean;
};

export function computeFinal(
  preScore: number,
  surveyScore: number,
  surveyorDecision: "LAYAK" | "TIDAK_LAYAK",
): FinalResult {
  const combined = Math.round((preScore + surveyScore) / 2);
  return {
    combined,
    approved: surveyorDecision === "LAYAK" && combined >= PASS_SCORE,
  };
}
