import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { STATUS_LABELS } from "@/lib/config";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [studentCount, groups] = await Promise.all([
    prisma.student.count(),
    prisma.application.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const count = (status: string) => groups.find((g) => g.status === status)?._count._all ?? 0;
  const total = groups.reduce((sum, g) => sum + g._count._all, 0);

  return (
    <>
      <h1>Dashboard</h1>
      <p className="subtitle">Ringkasan proses pengajuan bantuan biaya pendidikan.</p>

      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <div className="card stat">
          <div className="num">{studentCount}</div>
          <div className="label">Siswa terdaftar</div>
        </div>
        <div className="card stat">
          <div className="num">{total}</div>
          <div className="label">Total pengajuan</div>
        </div>
        <div className="card stat">
          <div className="num">{count("DIAJUKAN")}</div>
          <div className="label">Perlu penilaian awal</div>
        </div>
        <div className="card stat">
          <div className="num">{count("SURVEI")}</div>
          <div className="label">Menunggu survei rumah</div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Status pengajuan</h2>
          <table>
            <tbody>
              {Object.keys(STATUS_LABELS).map((s) => (
                <tr key={s}>
                  <td>
                    <StatusBadge status={s} />
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <Link href={`/applications?status=${s}`}>{count(s)} pengajuan</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Alur proses</h2>
          <ol style={{ paddingLeft: 18, margin: 0 }}>
            <li>Siswa mengisi form dan mengunggah dokumen sendiri (tanpa diketik ulang).</li>
            <li>Asesor memeriksa pratinjau dokumen dan melihat skor awal otomatis.</li>
            <li>Pengajuan yang direkomendasikan masuk antrean survei rumah.</li>
            <li>Surveyor mengisi hasil survei; sistem menghitung keputusan akhir.</li>
          </ol>
          <div className="actions" style={{ marginTop: 14 }}>
            <Link className="btn" href="/ajukan">Buka form pengajuan siswa</Link>
          </div>
        </div>
      </div>
    </>
  );
}
