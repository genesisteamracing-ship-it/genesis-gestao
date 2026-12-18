import type {
  CanvaConnectionStatusDTO,
  CanvaDesignSummaryDTO,
} from "@/types/portfolio";

export async function getCanvaConnectionStatus(): Promise<CanvaConnectionStatusDTO> {
  const res = await fetch("/api/portfolio/canva/status", { cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as CanvaConnectionStatusDTO & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Erro ao consultar conexão Canva.");
  }
  return data;
}

export async function disconnectCanvaAccount(): Promise<void> {
  const res = await fetch("/api/portfolio/canva/status", { method: "DELETE" });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "Erro ao desconectar conta Canva.");
  }
}

export async function searchCanvaDesignsApi(
  query?: string
): Promise<CanvaDesignSummaryDTO[]> {
  const qs = query ? `?query=${encodeURIComponent(query)}` : "";
  const res = await fetch(`/api/portfolio/canva/designs${qs}`, {
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    designs?: CanvaDesignSummaryDTO[];
    code?: string;
    error?: string;
  };
  if (!res.ok) {
    const err = new Error(
      data.error || "Erro ao buscar designs no Canva."
    ) as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data.designs ?? [];
}
