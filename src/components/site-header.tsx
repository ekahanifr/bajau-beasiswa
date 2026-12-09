"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteHeader() {
  const pathname = usePathname();

  if (pathname === "/ajukan") return null;

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        Bantuan Pendidikan
      </Link>
      <nav>
        <Link href="/">Dashboard</Link>
        <Link href="/students">Siswa</Link>
        <Link href="/applications">Pengajuan</Link>
        <Link href="/ajukan">Form siswa</Link>
      </nav>
    </header>
  );
}
