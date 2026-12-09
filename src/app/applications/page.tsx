import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { REQUIRED_DOCUMENTS, STATUS_LABELS } from "@/lib/config";
import { dateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ status?: string }> };

const FILTERS = ["", ...Object.keys(STATUS_LABELS)];

export default async function ApplicationsPage({ searchParams }: Props) {
  const { status = "" } = await searchParams;
  const active = FILTERS.includes(status) ? status : "";

  const apps = await prisma.application.findMany({
    where: active ? { status: active } : undefined,
    orderBy: { id: "desc" },
    include: { student: true, documents: true },
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pengajuan bantuan</h1>
          <p className="subtitle">{apps.length} pengajuan</p>
        </div>
      </div>

      <div className="tabs">
        <Link href="/applications" className={active === "" ? "active" : ""}>Semua</Link>
        {Object.entries(STATUS_LABELS).map(([key, label]) => (
          <Link key={key} href={`/applications?status=${key}`} className={active === key ? "active" : ""}>
            {label}
          </Link>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Kelas</th>
              <th>Diajukan</th>
              <th>Dokumen</th>
              <th>Skor awal</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {apps.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">Tidak ada pengajuan.</td>
              </tr>
            )}
            {apps.map((app) => {
              const verifiedCount = REQUIRED_DOCUMENTS.filter((t) =>
                app.documents.some((d) => d.type === t && d.verified),
              ).length;
              return (
                <tr key={app.id}>
                  <td>
                    {app.student.name}
                    <div className="muted" style={{ fontSize: 12 }}>{app.student.nisn}</div>
                  </td>
                  <td>{app.student.className}</td>
                  <td className="muted">{dateTime(app.submittedAt)}</td>
                  <td>
                    <span className={verifiedCount === REQUIRED_DOCUMENTS.length ? "ok-text" : "warn-text"}>
                      {verifiedCount}/{REQUIRED_DOCUMENTS.length} terverifikasi
                    </span>
                  </td>
                  <td>{app.preScore ?? <span className="muted">belum dinilai</span>}</td>
                  <td><StatusBadge status={app.status} /></td>
                  <td><Link href={`/applications/${app.id}`}>Buka</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
