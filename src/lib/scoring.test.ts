import { test } from "node:test";
import assert from "node:assert/strict";
import {
  incomeScore,
  dependentsScore,
  computePreScore,
  computeSurveyScore,
  computeFinal,
} from "./scoring";

test("skor penghasilan mengikuti batas kelompok", () => {
  assert.equal(incomeScore(0), 40);
  assert.equal(incomeScore(1_000_000), 40);
  assert.equal(incomeScore(1_000_001), 30);
  assert.equal(incomeScore(2_000_000), 30);
  assert.equal(incomeScore(3_500_000), 15);
  assert.equal(incomeScore(3_500_001), 0);
});

test("skor tanggungan dibatasi maksimal 5 orang", () => {
  assert.equal(dependentsScore(0), 0);
  assert.equal(dependentsScore(3), 15);
  assert.equal(dependentsScore(9), 25);
});

test("pengajuan dengan dokumen lengkap dan skor cukup disarankan", () => {
  const r = computePreScore({
    parentIncome: 800_000,
    dependents: 4,
    specialStatus: null,
    sktmVerified: true,
    requiredDocsComplete: true,
  });
  // 40 + 20 + 0 + 20 = 80
  assert.equal(r.total, 80);
  assert.equal(r.suggested, true);
});

test("dokumen belum lengkap tidak pernah disarankan walau skor tinggi", () => {
  const r = computePreScore({
    parentIncome: 500_000,
    dependents: 5,
    specialStatus: "YATIM",
    sktmVerified: false,
    requiredDocsComplete: false,
  });
  assert.equal(r.total, 40 + 25 + 15 + 0);
  assert.equal(r.suggested, false);
});

test("skor survei dan keputusan akhir", () => {
  const s = computeSurveyScore({ housing: "TIDAK_LAYAK", vehicle: "TANPA_KENDARAAN", surveyorRating: 5 });
  assert.equal(s.total, 50 + 30 + 20);

  const approved = computeFinal(80, 100, "LAYAK");
  assert.equal(approved.combined, 90);
  assert.equal(approved.approved, true);

  const rejectedBySurveyor = computeFinal(80, 100, "TIDAK_LAYAK");
  assert.equal(rejectedBySurveyor.approved, false);

  const lowCombined = computeFinal(30, 40, "LAYAK");
  assert.equal(lowCombined.combined, 35);
  assert.equal(lowCombined.approved, false);
});
