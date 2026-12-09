import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  DOCUMENT_LABELS,
  HOUSING_LABELS,
  PASS_SCORE,
  REQUIRED_DOCUMENTS,
  SPECIAL_STATUS_LABELS,
  VEHICLE_LABELS,
  type DocType,
} from "@/lib/config";
import { computePreScore } from "@/lib/scoring";
import { dateTime, rupiah } from "@/lib/format";
import {
  assessApplicationAction,
  setDocumentVerifiedAction,
  submitSurveyAction,
} from "@/app/actions";
import { Alert, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function ApplicationDetailPage({ params, searchParams }: Props) {
  const { id: rawId } = await params;
  const { error } = await searchParams;
  const id = Number(rawId);
  if (!Number.isInteger(id)) notFound();

  const app = await prisma.application.findUnique({
    where: { id },
    include: { student: true, documents: true },
  });
  if (!app) notFound();

  const s = app.student;
  const docs = [...app.documents].sort(
    (a, b) => REQUIRED_DOCUMENTS.indexOf(a.type as DocType) - REQUIRED_DOCUMENTS.indexOf(b.type as DocType),
  );
  const requiredDocsComplete = REQUIRED_DOCUMENTS.every((t) =>
    docs.some((d) => d.type === t && d.verified),
  );
  const sktmVerified = docs.some((d) => d.type === "SKTM" && d.verified);

  // Skor awal: pakai hasil tersimpan jika sudah dinilai, jika belum tampilkan perkiraan live.
  const live = computePreScore({
    parentIncome: s.parentIncome,
    dependents: s.dependents,
    specialStatus: s.specialStatus,
    sktmVerified,
    requiredDocsComplete,
  });
  const assessed = app.preScore !== null;
  const breakdown = assessed
    ? {
        scoreIncome: app.scoreIncome ?? 0,
        scoreDependents: app.scoreDependents ?? 0,
        scoreSpecial: app.scoreSpecial ?? 0,
        scoreSktm: app.scoreSktm ?? 0,
        total: app.preScore ?? 0,
      }
    : live;

  const isOpen = app.status === "DIAJUKAN";
  const isSurvey = app.status === "SURVEI";
  const isDecided = app.status === "DISETUJUI" || app.status === "DITOLAK";

  return (
    <>
      <p style={{ marginTop: 0 }}>
        <Link href="/applications">← Kembali ke daftar pengajuan</Link>
      </p>

      <div className="page-head">
        <div>
          <h1>{s.name}</h1>
          <p className="subtitle">NISN {s.nisn} · Kelas {s.className}</p>
        </div>
        <StatusBadge status={app.status} />
      </div>

      <Alert kind="error" message={error} />

      <div className="grid grid-2">
        {/* Data siswa */}
        <div className="card">
          <h2>Data siswa</h2>
          <dl className="kv">
            <dt>Jenis kelamin</dt><dd>{s.gender === "L" ? "Laki-laki" : "Perempuan"}</dd>
            <dt>Orang tua / wali</dt><dd>{s.parentName}</dd>
            <dt>Alamat</dt><dd>{s.address}</dd>
            <dt>Telepon</dt><dd>{s.phone ?? "-"}</dd>
            <dt>Penghasilan ortu</dt><dd>{rupiah(s.parentIncome)} / bulan</dd>
            <dt>Tanggungan</dt><dd>{s.dependents} orang</dd>
            <dt>Kondisi khusus</dt><dd>{s.specialStatus ? SPECIAL_STATUS_LABELS[s.specialStatus] : "-"}</dd>
            <dt>Diajukan</dt><dd>{dateTime(app.submittedAt)}</dd>
          </dl>
        </div>

        {/* Dokumen */}
        <div className="card">
          <h2>Dokumen pendukung</h2>
          <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
            Periksa pratinjau tiap dokumen, lalu tandai terverifikasi. Dokumen wajib harus terverifikasi sebelum pengajuan bisa direkomendasikan.
          </p>
          {docs.length === 0 && <p className="muted">Belum ada dokumen.</p>}
          {docs.map((d) => (
            <div key={d.id} style={{ borderBottom: "1px solid var(--border)", padding: "12px 0" }}>
              <div className="doc-line" style={{ border: "none", padding: 0 }}>
                <div>
                  <div><b>{d.type}</b> · {DOCUMENT_LABELS[d.type as DocType] ?? d.type}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {d.fileName}
                    {d.sizeBytes ? ` · ${(d.sizeBytes / 1024).toFixed(0)} KB` : ""}
                  </div>
                </div>
                <div className="actions">
                  <span className={d.verified ? "ok-text" : "warn-text"}>
                    {d.verified ? "Terverifikasi" : "Belum"}
                  </span>
                  {isOpen && (
                    <form action={setDocumentVerifiedAction}>
                      <input type="hidden" name="applicationId" value={app.id} />
                      <input type="hidden" name="documentId" value={d.id} />
                      <input type="hidden" name="verified" value={d.verified ? "0" : "1"} />
                      <button className="btn small secondary" type="submit">
                        {d.verified ? "Batalkan" : "Verifikasi"}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {d.storedPath && d.mimeType ? (
                <div style={{ marginTop: 10 }}>
                  <a href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer" style={{ fontSize: 13 }}>
                    Buka di tab baru ↗
                  </a>
                  {d.mimeType.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/documents/${d.id}`}
                      alt={`Pratinjau ${d.type}`}
                      style={{ display: "block", maxWidth: "100%", marginTop: 8, border: "1px solid var(--border)", borderRadius: 6 }}
                    />
                  ) : (
                    <iframe
                      src={`/api/documents/${d.id}`}
                      title={`Pratinjau ${d.type}`}
                      style={{ display: "block", width: "100%", height: 480, marginTop: 8, border: "1px solid var(--border)", borderRadius: 6 }}
                    />
                  )}
                </div>
              ) : (
                <p className="muted" style={{ fontSize: 13, margin: "8px 0 0" }}>
                  Data contoh (dummy), tidak ada file yang bisa dipratinjau.
                </p>
              )}
            </div>
          ))}
          {!requiredDocsComplete && (
            <p className="warn-text" style={{ fontSize: 13, marginBottom: 0 }}>
              Dokumen wajib belum lengkap: {REQUIRED_DOCUMENTS.filter((t) => !docs.some((d) => d.type === t && d.verified)).join(", ")}
            </p>
          )}
        </div>
      </div>

      {/* Penilaian awal */}
      <div className="card">
        <h2>Penilaian awal (otomatis)</h2>
        <div className="grid grid-2" style={{ gap: 24 }}>
          <div>
            <table>
              <tbody>
                <tr><td>Penghasilan orang tua</td><td style={{ textAlign: "right" }}>{breakdown.scoreIncome} / 40</td></tr>
                <tr><td>Jumlah tanggungan</td><td style={{ textAlign: "right" }}>{breakdown.scoreDependents} / 25</td></tr>
                <tr><td>Kondisi khusus</td><td style={{ textAlign: "right" }}>{breakdown.scoreSpecial} / 15</td></tr>
                <tr><td>SKTM terverifikasi</td><td style={{ textAlign: "right" }}>{breakdown.scoreSktm} / 20</td></tr>
              </tbody>
            </table>
            <p className="score-total" style={{ marginTop: 12 }}>
              {breakdown.total} <span className="muted" style={{ fontSize: 14, fontWeight: 400 }}>/ 100</span>
            </p>
            {!assessed && <p className="muted" style={{ fontSize: 13, margin: 0 }}>Perkiraan. Belum dinilai asesor.</p>}
          </div>
          <div>
            {live.suggested ? (
              <p className="ok-text">Disarankan untuk survei rumah (dokumen lengkap, skor ≥ {PASS_SCORE}).</p>
            ) : (
              <p className="warn-text">
                {!requiredDocsComplete
                  ? "Tidak bisa direkomendasikan: dokumen belum lengkap."
                  : `Tidak disarankan: skor di bawah ${PASS_SCORE}.`}
              </p>
            )}
            {app.assessorNote && (
              <p><span className="muted">Catatan asesor:</span> {app.assessorNote}</p>
            )}
            {app.assessedAt && <p className="muted" style={{ fontSize: 13 }}>Dinilai {dateTime(app.assessedAt)}</p>}
          </div>
        </div>

        {isOpen && (
          <form action={assessApplicationAction} className="stack" style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
            <input type="hidden" name="applicationId" value={app.id} />
            <label>
              Catatan asesor (opsional)
              <textarea name="note" />
            </label>
            <div className="actions">
              <button className="btn" type="submit" name="decision" value="recommend">Rekomendasikan survei</button>
              <button className="btn danger" type="submit" name="decision" value="reject">Tolak pengajuan</button>
            </div>
          </form>
        )}
      </div>

      {/* Survei rumah */}
      {isSurvey && (
        <div className="card">
          <h2>Survei rumah</h2>
          <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
            Isi hasil kunjungan. Keputusan akhir: disetujui jika surveyor menyatakan layak dan skor gabungan (skor awal + skor survei) ≥ {PASS_SCORE}.
          </p>
          <form action={submitSurveyAction} className="stack">
            <input type="hidden" name="applicationId" value={app.id} />
            <div className="row2">
              <label>
                Nama surveyor
                <input type="text" name="surveyorName" required />
              </label>
              <label>
                Penilaian tingkat kebutuhan (1 = rendah, 5 = sangat tinggi)
                <select name="surveyorRating" defaultValue="3">
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
            <div className="row2">
              <label>
                Kondisi rumah
                <select name="housing" defaultValue="SEDERHANA">
                  {Object.entries(HOUSING_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label>
                Kepemilikan kendaraan
                <select name="vehicle" defaultValue="MOTOR">
                  {Object.entries(VEHICLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            </div>
            <label>
              Keputusan surveyor
              <select name="surveyorDecision" defaultValue="LAYAK">
                <option value="LAYAK">Layak menerima bantuan</option>
                <option value="TIDAK_LAYAK">Tidak layak menerima bantuan</option>
              </select>
            </label>
            <label>
              Catatan survei
              <textarea name="note" />
            </label>
            <div className="actions">
              <button className="btn" type="submit">Simpan hasil survei</button>
            </div>
          </form>
        </div>
      )}

      {/* Hasil akhir */}
      {isDecided && (
        <div className="card">
          <h2>Hasil survei & keputusan akhir</h2>
          <dl className="kv">
            <dt>Surveyor</dt><dd>{app.surveyorName ?? "-"}</dd>
            <dt>Kondisi rumah</dt><dd>{app.housingCondition ? HOUSING_LABELS[app.housingCondition] : "-"}</dd>
            <dt>Kendaraan</dt><dd>{app.vehicleOwnership ? VEHICLE_LABELS[app.vehicleOwnership] : "-"}</dd>
            <dt>Penilaian kebutuhan</dt><dd>{app.surveyorRating ?? "-"} / 5</dd>
            <dt>Keputusan surveyor</dt><dd>{app.surveyorDecision === "LAYAK" ? "Layak" : "Tidak layak"}</dd>
            <dt>Skor survei</dt><dd>{app.surveyScore ?? "-"} / 100</dd>
            <dt>Skor gabungan</dt><dd>{app.finalScore ?? "-"} / 100</dd>
            <dt>Catatan survei</dt><dd>{app.surveyNote ?? "-"}</dd>
            <dt>Diputuskan</dt><dd>{dateTime(app.decidedAt)}</dd>
          </dl>
          <p style={{ marginTop: 14, marginBottom: 0 }}>
            Keputusan: <StatusBadge status={app.status} />
          </p>
        </div>
      )}
    </>
  );
}
