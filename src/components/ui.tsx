import { STATUS_LABELS } from "@/lib/config";

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status}`}>{STATUS_LABELS[status] ?? status}</span>;
}

export function Alert({ message, kind }: { message?: string; kind: "ok" | "error" }) {
  if (!message) return null;
  return <div className={`alert ${kind}`}>{message}</div>;
}
