import { test } from "node:test";
import assert from "node:assert/strict";
import { detectFileKind, validateUpload, MAX_UPLOAD_BYTES } from "./uploads";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]); // %PDF-1
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]); // MZ (executable)

test("jenis file dikenali dari isi, bukan nama", () => {
  assert.equal(detectFileKind(pdf)?.mime, "application/pdf");
  assert.equal(detectFileKind(png)?.mime, "image/png");
  assert.equal(detectFileKind(jpg)?.mime, "image/jpeg");
  assert.equal(detectFileKind(exe), null);
});

test("file kosong, terlalu besar, atau bukan JPG/PNG/PDF ditolak", () => {
  assert.ok("error" in validateUpload(new Uint8Array(0), "KK"));
  assert.ok("error" in validateUpload(exe, "KK"));
  const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
  big.set(pdf, 0);
  assert.ok("error" in validateUpload(big, "KK"));
  assert.ok("kind" in validateUpload(pdf, "KK"));
});
