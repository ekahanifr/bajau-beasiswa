"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { REQUIRED_DOCUMENTS, type DocType } from "@/lib/config";
import { computePreScore, computeSurveyScore, computeFinal } from "@/lib/scoring";
import { validateStudent, type RawStudent } from "@/lib/students";
import { storeUpload, validateUpload } from "@/lib/uploads";

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function docsComplete(docs: { type: string; verified: boolean }[]): boolean {
  return REQUIRED_DOCUMENTS.every((t) => docs.some((d) => d.type === t && d.verified));
}

function sktmVerified(docs: { type: string; verified: boolean }[]): boolean {
  return docs.some((d) => d.type === "SKTM" && d.verified);
}

// ---------------------------------------------------------------------------
// Pengajuan dari siswa (form publik, tanpa login; identitas memakai NISN)
// ---------------------------------------------------------------------------

export async function submitApplicationAction(formData: FormData) {
  const base = "/ajukan";
  const errorUrl = (msg: string) => `${base}?error=${encodeURIComponent(msg)}`;

  const raw: RawStudent = {
    nisn: str(formData, "nisn"),
    nama: str(formData, "nama"),
    kelas: str(formData, "kelas"),
    jenis_kelamin: str(formData, "jenis_kelamin"),
    nama_orang_tua: str(formData, "nama_orang_tua"),
    alamat: str(formData, "alamat"),
    telepon: str(formData, "telepon"),
    penghasilan_orang_tua: str(formData, "penghasilan_orang_tua"),
    jumlah_tanggungan: str(formData, "jumlah_tanggungan"),
    status_khusus: str(formData, "status_khusus"),
    dokumen: [...REQUIRED_DOCUMENTS],
  };

  const result = validateStudent(raw);
  if (!result.ok) redirect(errorUrl(result.error));
  const data = result.data;

  // Semua dokumen wajib harus diunggah.
  const prepared: { type: DocType; fileName: string; bytes: Uint8Array; mime: string; ext: string }[] = [];
  for (const type of REQUIRED_DOCUMENTS) {
    const file = formData.get(`file_${type}`);
    if (!(file instanceof File) || file.size === 0) redirect(errorUrl(`Dokumen ${type} wajib diunggah`));
    const f = file as File;
    const bytes = new Uint8Array(await f.arrayBuffer());
    const check = validateUpload(bytes, type);
    if ("error" in check) redirect(errorUrl(check.error));
    prepared.push({ type, fileName: f.name.slice(0, 255), bytes, mime: check.kind.mime, ext: check.kind.ext });
  }

  // Satu NISN hanya boleh punya satu pengajuan yang sedang berjalan.
  const existing = await prisma.student.findUnique({
    where: { nisn: data.nisn },
    include: { applications: { where: { status: { in: ["DIAJUKAN", "SURVEI"] } } } },
  });
  if (existing && existing.applications.length > 0) {
    redirect(errorUrl("Pengajuan untuk NISN ini masih diproses. Hubungi operator sekolah jika ada perubahan."));
  }

  // Simpan file dulu, lalu catat di database.
  const saved: { type: DocType; fileName: string; storedPath: string; mimeType: string; sizeBytes: number }[] = [];
  for (const p of prepared) {
    const storedPath = await storeUpload(p.bytes, { mime: p.mime, ext: p.ext });
    saved.push({
      type: p.type,
      fileName: p.fileName,
      storedPath,
      mimeType: p.mime,
      sizeBytes: p.bytes.length,
    });
  }

  const { documents: _documents, ...fields } = data;
  await prisma.$transaction(async (tx) => {
    const student = await tx.student.upsert({
      where: { nisn: fields.nisn },
      create: fields,
      update: fields,
    });
    await tx.application.create({
      data: {
        studentId: student.id,
        documents: { create: saved },
      },
    });
  }, { timeout: 60_000 });

  revalidatePath("/applications");
  revalidatePath("/students");
  redirect(`${base}?sukses=${encodeURIComponent(data.nisn)}`);
}

// ---------------------------------------------------------------------------
// Verifikasi dokumen (operator/asesor)
// ---------------------------------------------------------------------------

export async function setDocumentVerifiedAction(formData: FormData) {
  const applicationId = Number(str(formData, "applicationId"));
  const documentId = Number(str(formData, "documentId"));
  const verified = str(formData, "verified") === "1";
  const base = `/applications/${applicationId}`;

  const app = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!app || app.status !== "DIAJUKAN") {
    redirect(`${base}?error=${encodeURIComponent("Dokumen hanya bisa diubah saat pengajuan masih berstatus Diajukan")}`);
  }

  await prisma.document.update({ where: { id: documentId }, data: { verified } });
  revalidatePath(base);
  redirect(base);
}

// ---------------------------------------------------------------------------
// Penilaian awal (asesor)
// ---------------------------------------------------------------------------

export async function assessApplicationAction(formData: FormData) {
  const applicationId = Number(str(formData, "applicationId"));
  const decision = str(formData, "decision"); // "recommend" | "reject"
  const note = str(formData, "note").trim();

  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { student: true, documents: true },
  });
  if (!app) redirect("/applications");
  const base = `/applications/${applicationId}`;

  if (app.status !== "DIAJUKAN") {
    redirect(`${base}?error=${encodeURIComponent("Pengajuan ini sudah dinilai")}`);
  }
  const complete = docsComplete(app.documents);
  if (decision === "recommend" && !complete) {
    redirect(`${base}?error=${encodeURIComponent("Pengajuan tidak bisa direkomendasikan: dokumen wajib (SKTM, KK, Rapor) belum lengkap dan terverifikasi")}`);
  }
  if (decision !== "recommend" && decision !== "reject") {
    redirect(`${base}?error=${encodeURIComponent("Keputusan tidak valid")}`);
  }

  const score = computePreScore({
    parentIncome: app.student.parentIncome,
    dependents: app.student.dependents,
    specialStatus: app.student.specialStatus,
    sktmVerified: sktmVerified(app.documents),
    requiredDocsComplete: complete,
  });

  await prisma.application.update({
    where: { id: applicationId },
    data: {
      scoreIncome: score.scoreIncome,
      scoreDependents: score.scoreDependents,
      scoreSpecial: score.scoreSpecial,
      scoreSktm: score.scoreSktm,
      preScore: score.total,
      assessorNote: note || null,
      assessedAt: new Date(),
      status: decision === "recommend" ? "SURVEI" : "DITOLAK",
    },
  });

  revalidatePath("/applications");
  revalidatePath(base);
  redirect(base);
}

// ---------------------------------------------------------------------------
// Survei rumah dan keputusan akhir (surveyor)
// ---------------------------------------------------------------------------

export async function submitSurveyAction(formData: FormData) {
  const applicationId = Number(str(formData, "applicationId"));
  const base = `/applications/${applicationId}`;

  const app = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!app) redirect("/applications");
  if (app.status !== "SURVEI") {
    redirect(`${base}?error=${encodeURIComponent("Pengajuan ini tidak sedang menunggu survei")}`);
  }

  const surveyorName = str(formData, "surveyorName").trim();
  const housing = str(formData, "housing");
  const vehicle = str(formData, "vehicle");
  const rating = Number(str(formData, "surveyorRating"));
  const decision = str(formData, "surveyorDecision");
  const note = str(formData, "note").trim();

  if (!surveyorName) redirect(`${base}?error=${encodeURIComponent("Nama surveyor wajib diisi")}`);
  if (decision !== "LAYAK" && decision !== "TIDAK_LAYAK") {
    redirect(`${base}?error=${encodeURIComponent("Keputusan surveyor tidak valid")}`);
  }

  const survey = computeSurveyScore({ housing, vehicle, surveyorRating: rating });
  const final = computeFinal(app.preScore ?? 0, survey.total, decision);

  await prisma.application.update({
    where: { id: applicationId },
    data: {
      surveyorName,
      housingCondition: housing,
      vehicleOwnership: vehicle,
      surveyorRating: rating,
      surveyorDecision: decision,
      surveyScore: survey.total,
      surveyNote: note || null,
      surveyedAt: new Date(),
      finalScore: final.combined,
      decidedAt: new Date(),
      status: final.approved ? "DISETUJUI" : "DITOLAK",
    },
  });

  revalidatePath("/applications");
  revalidatePath(base);
  redirect(base);
}
