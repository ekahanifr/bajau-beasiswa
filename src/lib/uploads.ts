import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB per file
export const ALLOWED_UPLOAD_TYPES = "JPG, PNG, atau PDF";

const STORAGE_DIR = path.join(process.cwd(), "storage");

export type FileKind = { mime: string; ext: string };

/** Mengenali jenis file dari "tanda tangan" awal file (magic bytes), bukan dari nama atau header browser. */
export function detectFileKind(bytes: Uint8Array): FileKind | null {
  const starts = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts([0x25, 0x50, 0x44, 0x46])) return { mime: "application/pdf", ext: "pdf" }; // %PDF
  if (starts([0x89, 0x50, 0x4e, 0x47])) return { mime: "image/png", ext: "png" }; // PNG
  if (starts([0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" }; // JPEG
  return null;
}

/** Mengembalikan pesan error (Bahasa Indonesia) atau null jika file valid. */
export function validateUpload(bytes: Uint8Array, label: string): { error: string } | { kind: FileKind } {
  if (bytes.length === 0) return { error: `File ${label} kosong` };
  if (bytes.length > MAX_UPLOAD_BYTES) return { error: `File ${label} lebih dari 5 MB` };
  const kind = detectFileKind(bytes);
  if (!kind) return { error: `File ${label} harus berformat ${ALLOWED_UPLOAD_TYPES}` };
  return { kind };
}

/** Menyimpan file ke folder storage/ dengan nama acak. Mengembalikan nama file yang disimpan. */
export async function storeUpload(bytes: Uint8Array, kind: FileKind): Promise<string> {
  await mkdir(STORAGE_DIR, { recursive: true });
  const storedPath = `${randomUUID()}.${kind.ext}`;
  await writeFile(path.join(STORAGE_DIR, storedPath), bytes);
  return storedPath;
}

export async function readUpload(storedPath: string): Promise<Buffer> {
  // basename mencegah path traversal: hanya file langsung di dalam storage/ yang bisa dibaca.
  return readFile(path.join(STORAGE_DIR, path.basename(storedPath)));
}
