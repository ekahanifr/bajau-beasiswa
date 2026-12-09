import { prisma } from "@/lib/prisma";
import { readUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

// Melayani file dokumen untuk pratinjau (inline) di halaman admin.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc || !doc.storedPath || !doc.mimeType) {
    return new Response("File tidak tersedia", { status: 404 });
  }

  const data = await readUpload(doc.storedPath);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
