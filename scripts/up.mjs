// Satu perintah untuk semuanya, tanpa Docker:
//   npm run up
// 1. install dependency  2. jalankan MySQL lokal (root tanpa password)
// 3. buat tabel (prisma db push)  4. isi data dummy  5. jalankan aplikasi
//
// MySQL dijalankan oleh library mysql-memory-server: binary diunduh sekali dari cdn.mysql.com
// lalu disimpan. Data bersifat sementara: setiap kali dijalankan, database dibuat ulang dan diisi seed.
// Jika ingin memakai MySQL sendiri, set env DATABASE_URL sebelum menjalankan (lihat README).
import { spawn, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const IS_WIN = process.platform === "win32";
const APP_URL = "http://localhost:3000";
const DB_NAME = "bantuan_sekolah";

function step(title) {
  console.log(`\n▶ ${title}`);
}

function fail(msg) {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
}

function run(cmd, args, env = process.env) {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: IS_WIN, env });
  if (r.status !== 0) fail(`Gagal menjalankan: ${cmd} ${args.join(" ")}`);
}

// 1. Dependency (idempotent; cepat jika sudah terpasang)
step("Install dependency (npm install)");
run("npm", ["install", "--no-audit", "--no-fund"]);

// Library baru tersedia setelah npm install, jadi di-import dinamis di sini.
const { createDB } = await import("mysql-memory-server");

// 2. MySQL lokal
let db = null;
let databaseUrl = process.env.DATABASE_URL;

if (databaseUrl) {
  step("Memakai DATABASE_URL dari environment (MySQL sendiri)");
} else {
  step("Menjalankan MySQL lokal (root tanpa password)");
  console.log("  Pertama kali: binary MySQL (±200 MB) diunduh dari cdn.mysql.com. Harap tunggu.");
  try {
    db = await createDB({
      version: "8.4.x",
      dbName: DB_NAME,
      downloadBinaryOnce: true,
    });
  } catch (e) {
    fail(
      `Gagal menjalankan MySQL: ${e?.message ?? e}\n` +
        "  Pastikan koneksi internet tersedia untuk unduhan pertama, atau pakai MySQL sendiri dengan\n" +
        '  menjalankan: DATABASE_URL="mysql://user:password@127.0.0.1:3306/bantuan_sekolah" npm run up',
    );
  }
  databaseUrl = `mysql://${db.username}@127.0.0.1:${db.port}/${DB_NAME}`;
  console.log(`  MySQL berjalan di port ${db.port}`);
}

// Simpan koneksi ke .env supaya `npm run dev` bisa dijalankan terpisah (selama MySQL masih hidup).
writeFileSync(".env", `DATABASE_URL="${databaseUrl}"\n`);
const env = { ...process.env, DATABASE_URL: databaseUrl };

const shutdown = async (code = 0) => {
  if (db) {
    try {
      await db.stop();
    } catch {
      // abaikan: proses sedang berhenti
    }
  }
  process.exit(code);
};

// 3. Tabel database
step("Membuat tabel database (prisma db push)");
run("npx", ["prisma", "db", "push", "--skip-generate"], env);

// 4. Data dummy
step("Mengisi data dummy (prisma db seed)");
run("npx", ["prisma", "db", "seed"], env);

// 5. Aplikasi
step(`Menjalankan aplikasi di ${APP_URL}`);
console.log("  Tekan Ctrl+C untuk berhenti (MySQL lokal ikut berhenti).\n");
const dev = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev"], {
  stdio: "inherit",
  env,
});
dev.on("exit", (code) => shutdown(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => dev.kill(sig));
}
