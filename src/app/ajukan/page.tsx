import { submitApplicationAction } from "@/app/actions";
import { DOCUMENT_LABELS, REQUIRED_DOCUMENTS, SPECIAL_STATUS_LABELS } from "@/lib/config";
import { Alert } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ error?: string; sukses?: string }> };

export default async function AjukanPage({ searchParams }: Props) {
  const { error, sukses } = await searchParams;

  if (sukses) {
    return (
      <>
        <h1>Pengajuan terkirim</h1>
        <div className="card" style={{ maxWidth: 680 }}>
          <Alert kind="ok" message={`Pengajuan untuk NISN ${sukses} sudah diterima dan akan diperiksa oleh sekolah.`} />
          <p className="muted">
            Anda tidak perlu mengirim dokumen lagi ke sekolah. Jika ada yang kurang, operator akan menghubungi Anda.
          </p>
          <a className="btn" href="/ajukan">Kembali ke form</a>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Form pengajuan bantuan pendidikan</h1>
      <p className="subtitle">
        Isi data diri dan unggah dokumen pendukung. Cukup gunakan NISN Anda, tanpa akun atau password.
      </p>
      <Alert kind="error" message={error} />

      <div className="card" style={{ maxWidth: 760 }}>
        <form action={submitApplicationAction} className="stack">
          <h2 style={{ marginBottom: 0 }}>Data siswa</h2>
          <div className="row2">
            <label>
              NISN (10 digit)
              <input type="text" name="nisn" required pattern="\d{10}" inputMode="numeric" />
            </label>
            <label>
              Nama lengkap siswa
              <input type="text" name="nama" required />
            </label>
          </div>

          <div className="row2">
            <label>
              Kelas
              <input type="text" name="kelas" placeholder="contoh: VIII B" required />
            </label>
            <label>
              Jenis kelamin
              <select name="jenis_kelamin" required defaultValue="">
                <option value="" disabled>Pilih</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </label>
          </div>

          <h2 style={{ marginBottom: 0, marginTop: 8 }}>Data orang tua / wali</h2>
          <div className="row2">
            <label>
              Nama orang tua / wali
              <input type="text" name="nama_orang_tua" required />
            </label>
            <label>
              Nomor telepon (opsional)
              <input type="text" name="telepon" inputMode="tel" />
            </label>
          </div>

          <label>
            Alamat lengkap
            <input type="text" name="alamat" required />
          </label>

          <div className="row2">
            <label>
              Penghasilan orang tua per bulan (Rp)
              <input type="number" name="penghasilan_orang_tua" min={0} required />
            </label>
            <label>
              Jumlah tanggungan keluarga (termasuk diri sendiri)
              <input type="number" name="jumlah_tanggungan" min={1} required />
            </label>
          </div>

          <label>
            Kondisi khusus (jika ada)
            <select name="status_khusus" defaultValue="">
              <option value="">Tidak ada</option>
              {Object.entries(SPECIAL_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <h2 style={{ marginBottom: 0, marginTop: 8 }}>Dokumen pendukung</h2>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            Format JPG, PNG, atau PDF. Maksimal 5 MB per file. Foto yang jelas dan tidak terpotong.
          </p>
          {REQUIRED_DOCUMENTS.map((type) => (
            <label key={type}>
              {DOCUMENT_LABELS[type]}
              <input
                type="file"
                name={`file_${type}`}
                accept="image/jpeg,image/png,application/pdf"
                required
              />
            </label>
          ))}

          <div className="actions" style={{ marginTop: 8 }}>
            <button className="btn" type="submit">Kirim pengajuan</button>
          </div>
        </form>
      </div>
    </>
  );
}
