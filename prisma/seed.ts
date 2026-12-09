// Mengisi data dummy untuk demo. Berjalan otomatis lewat `npm run up`.
// Jika tabel siswa sudah berisi data, seed dilewati (aman dijalankan ulang).
import { PrismaClient } from "@prisma/client";
import { HOUSING_LABELS, REQUIRED_DOCUMENTS, SPECIAL_STATUS_LABELS, VEHICLE_LABELS, type DocType } from "../src/lib/config";
import { computePreScore, computeSurveyScore, computeFinal } from "../src/lib/scoring";

const prisma = new PrismaClient();

const NAMES = [
  "Aditya Pratama", "Siti Nurhaliza", "Bagas Saputra", "Dewi Lestari", "Fajar Ramadhan",
  "Putri Anggraini", "Rizki Maulana", "Nadia Safitri", "Yoga Firmansyah", "Ayu Wulandari",
  "Galih Permana", "Intan Permatasari", "Hendra Kusuma", "Laila Rahmawati", "Dimas Setiawan",
  "Mega Oktaviani", "Reza Aditya", "Sari Melati", "Tegar Wijaya", "Kirana Dewi",
  "Wahyu Hidayat", "Zahra Amelia", "Bima Sakti", "Nisa Fauziah", "Rama Dhani",
  "Tiara Ningsih", "Agus Salim", "Dinda Puspita", "Farhan Akbar", "Rani Kusumawati",
];
const CLASSES = ["VII A", "VII B", "VIII A", "VIII B", "IX A", "IX B"];
const PARENTS = ["Suparman", "Hartini", "Joko Widodo", "Sumiati", "Karno", "Yuni", "Wasis", "Ratna"];

// Generator acak deterministik (LCG) supaya data demo selalu sama.
function makeRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function main() {
  if ((await prisma.student.count()) > 0) {
    console.log("Data siswa sudah ada, seed dilewati.");
    return;
  }

  const rand = makeRandom(42);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const specialKeys = Object.keys(SPECIAL_STATUS_LABELS);
  const housingKeys = Object.keys(HOUSING_LABELS);
  const vehicleKeys = Object.keys(VEHICLE_LABELS);

  for (let i = 0; i < NAMES.length; i++) {
    // Tahap data demo: 0-7 baru diajukan, 8-13 menunggu survei, 14-21 sudah diputuskan, sisanya ditolak asesor.
    const stage = i < 8 ? "open" : i < 14 ? "survey" : i < 22 ? "decided" : "rejected";
    const name = NAMES[i];
    const nisn = `0060${String(100000 + i).padStart(6, "0")}`;
    const parentIncome = Math.round((400_000 + rand() * 4_600_000) / 50_000) * 50_000;
    const dependents = 1 + Math.floor(rand() * 6);
    const specialStatus = rand() < 0.2 ? pick(specialKeys) : null;

    const student = await prisma.student.create({
      data: {
        nisn,
        name,
        className: pick(CLASSES),
        gender: rand() < 0.5 ? "L" : "P",
        parentName: `${pick(PARENTS)} (orang tua ${name.split(" ")[0]})`,
        address: `Jl. Melati No. ${1 + Math.floor(rand() * 90)}, RT 0${1 + Math.floor(rand() * 9)}/RW 0${1 + Math.floor(rand() * 9)}`,
        phone: rand() < 0.8 ? `0812${String(10000000 + Math.floor(rand() * 89999999))}` : null,
        parentIncome,
        dependents,
        specialStatus,
      },
    });

    const docsVerified = (type: DocType) =>
      stage === "open" ? rand() < 0.5 : stage === "rejected" ? type !== "KK" || rand() < 0.5 : true;

    const app = await prisma.application.create({
      data: {
        studentId: student.id,
        documents: {
          create: REQUIRED_DOCUMENTS.map((type) => ({
            type,
            fileName: `${type}_${nisn}.pdf`,
            verified: docsVerified(type),
          })),
        },
      },
      include: { documents: true },
    });

    if (stage === "open") continue;

    // Penilaian awal oleh asesor (dummy).
    const complete = app.documents.every((d) => d.verified);
    const sktmVerified = app.documents.some((d) => d.type === "SKTM" && d.verified);
    const pre = computePreScore({
      parentIncome,
      dependents,
      specialStatus,
      sktmVerified,
      requiredDocsComplete: complete,
    });

    const assessedAt = new Date(Date.now() - (i + 1) * 3_600_000);
    const assessData = {
      scoreIncome: pre.scoreIncome,
      scoreDependents: pre.scoreDependents,
      scoreSpecial: pre.scoreSpecial,
      scoreSktm: pre.scoreSktm,
      preScore: pre.total,
      assessedAt,
    };

    if (stage === "rejected") {
      await prisma.application.update({
        where: { id: app.id },
        data: { ...assessData, status: "DITOLAK", assessorNote: "Dokumen pendukung tidak lengkap saat verifikasi." },
      });
      continue;
    }

    if (stage === "survey") {
      await prisma.application.update({
        where: { id: app.id },
        data: { ...assessData, status: "SURVEI", assessorNote: "Dokumen lengkap, data sesuai. Lanjut survei rumah." },
      });
      continue;
    }

    // stage === "decided": isi hasil survei dan keputusan akhir.
    const housing = pick(housingKeys);
    const vehicle = pick(vehicleKeys);
    const rating = 1 + Math.floor(rand() * 5);
    const decision = rand() < 0.7 ? "LAYAK" : "TIDAK_LAYAK";
    const survey = computeSurveyScore({ housing, vehicle, surveyorRating: rating });
    const final = computeFinal(pre.total, survey.total, decision);

    await prisma.application.update({
      where: { id: app.id },
      data: {
        ...assessData,
        assessorNote: "Dokumen lengkap, data sesuai. Lanjut survei rumah.",
        surveyorName: pick(["Pak Hadi (guru BK)", "Bu Rini (wali kelas)", "Pak Doni (staf kesiswaan)"]),
        housingCondition: housing,
        vehicleOwnership: vehicle,
        surveyorRating: rating,
        surveyorDecision: decision,
        surveyScore: survey.total,
        surveyNote: decision === "LAYAK" ? "Kondisi sesuai data pengajuan." : "Kondisi ekonomi lebih baik dari data yang diajukan.",
        surveyedAt: new Date(Date.now() - i * 1_800_000),
        finalScore: final.combined,
        decidedAt: new Date(Date.now() - i * 1_800_000),
        status: final.approved ? "DISETUJUI" : "DITOLAK",
      },
    });
  }

  console.log(`Seed selesai: ${NAMES.length} siswa dummy dibuat.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
