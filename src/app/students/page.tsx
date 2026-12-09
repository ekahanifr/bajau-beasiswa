import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { dateTime } from "@/lib/format";
import { Alert, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string; msg?: string }> };

export default async function StudentsPage({ searchParams }: Props) {
  const { q = "", msg } = await searchParams;
  const term = q.trim();

  const students = await prisma.student.findMany({
    where: term
      ? { OR: [{ name: { contains: term } }, { nisn: { contains: term } }] }
      : undefined,
    orderBy: { name: "asc" },
    include: { applications: { orderBy: { id: "desc" }, take: 1 } },
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Data siswa</h1>
          <p className="subtitle">{students.length} siswa{term ? ` cocok dengan "${term}"` : ""}</p>
        </div>
        <div className="actions">
          <Link className="btn" href="/ajukan">Form pengajuan siswa</Link>
        </div>
      </div>

      <Alert kind="ok" message={msg} />

      <form className="actions" style={{ marginBottom: 14 }}>
        <input type="search" name="q" placeholder="Cari nama atau NISN" defaultValue={term} style={{ maxWidth: 320 }} />
        <button className="btn secondary" type="submit">Cari</button>
      </form>

      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>NISN</th>
              <th>Nama</th>
              <th>Kelas</th>
              <th>Penghasilan ortu</th>
              <th>Tanggungan</th>
              <th>Pengajuan terakhir</th>
              <th>Dicatat</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">Belum ada data siswa.</td>
              </tr>
            )}
            {students.map((s) => {
              const last = s.applications[0];
              return (
                <tr key={s.id}>
                  <td>{s.nisn}</td>
                  <td>
                    {last ? <Link href={`/applications/${last.id}`}>{s.name}</Link> : s.name}
                  </td>
                  <td>{s.className}</td>
                  <td>{s.parentIncome.toLocaleString("id-ID")}</td>
                  <td>{s.dependents}</td>
                  <td>{last ? <StatusBadge status={last.status} /> : <span className="muted">-</span>}</td>
                  <td className="muted">{dateTime(s.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
