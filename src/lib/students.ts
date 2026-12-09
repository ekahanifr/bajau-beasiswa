import { REQUIRED_DOCUMENTS, SPECIAL_STATUS_LABELS, type DocType } from "./config";

export type StudentData = {
  nisn: string;
  name: string;
  className: string;
  gender: string;
  parentName: string;
  address: string;
  phone: string | null;
  parentIncome: number;
  dependents: number;
  specialStatus: string | null;
  documents: DocType[];
};

/** Field mentah dari form siswa. */
export type RawStudent = {
  nisn: string;
  nama: string;
  kelas: string;
  jenis_kelamin: string;
  nama_orang_tua: string;
  alamat: string;
  telepon: string;
  penghasilan_orang_tua: string;
  jumlah_tanggungan: string;
  status_khusus: string;
  dokumen: string[];
};

export function validateStudent(raw: RawStudent): { ok: true; data: StudentData } | { ok: false; error: string } {
  const nisn = raw.nisn.trim();
  const name = raw.nama.trim();
  const className = raw.kelas.trim();
  const gender = raw.jenis_kelamin.trim().toUpperCase();
  const parentName = raw.nama_orang_tua.trim();
  const address = raw.alamat.trim();
  const phone = raw.telepon.trim() || null;
  const specialStatus = raw.status_khusus.trim().toUpperCase() || null;
  const income = Number(raw.penghasilan_orang_tua.replace(/[.\s]/g, ""));
  const dependents = Number(raw.jumlah_tanggungan.trim());

  if (!/^\d{10}$/.test(nisn)) return { ok: false, error: "NISN harus 10 digit angka" };
  if (!name) return { ok: false, error: "Nama siswa wajib diisi" };
  if (!className) return { ok: false, error: "Kelas wajib diisi" };
  if (gender !== "L" && gender !== "P") return { ok: false, error: "Jenis kelamin harus dipilih" };
  if (!parentName) return { ok: false, error: "Nama orang tua / wali wajib diisi" };
  if (!address) return { ok: false, error: "Alamat wajib diisi" };
  if (!Number.isInteger(income) || income < 0) {
    return { ok: false, error: "Penghasilan orang tua harus angka >= 0" };
  }
  if (!Number.isInteger(dependents) || dependents < 0) {
    return { ok: false, error: "Jumlah tanggungan harus bilangan bulat >= 0" };
  }
  if (specialStatus && !(specialStatus in SPECIAL_STATUS_LABELS)) {
    return { ok: false, error: "Kondisi khusus tidak valid" };
  }

  const documents: DocType[] = [];
  for (const d of raw.dokumen) {
    const type = d.trim().toUpperCase();
    if (!type) continue;
    if (!(REQUIRED_DOCUMENTS as readonly string[]).includes(type)) {
      return { ok: false, error: `Jenis dokumen "${type}" tidak dikenal` };
    }
    if (!documents.includes(type as DocType)) documents.push(type as DocType);
  }

  return {
    ok: true,
    data: {
      nisn,
      name,
      className,
      gender,
      parentName,
      address,
      phone,
      parentIncome: income,
      dependents,
      specialStatus,
      documents,
    },
  };
}
