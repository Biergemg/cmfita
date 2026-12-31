// Envío de la solicitud con reintentos. Todos los intentos llevan el mismo eventId, así el servidor y la hoja
// reconocen que es la misma solicitud. Solo hay éxito si el servidor confirma que quedó guardada.

export type SubmitResult =
  | { ok: true; folio?: string }
  | { ok: false; reason: "offline" | "rejected" | "too_many" | "failed" };

type Options = { fetchImpl?: typeof fetch; delays?: number[]; timeoutMs?: number; isOnline?: () => boolean };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function submitLead(payload: unknown, options: Options = {}): Promise<SubmitResult> {
  const {
    fetchImpl = fetch,
    delays = [0, 1500, 4000],
    timeoutMs = 45000,
    isOnline = () => typeof navigator === "undefined" || navigator.onLine !== false,
  } = options;

  for (const delay of delays) {
    if (delay) await wait(delay);
    if (!isOnline()) return { ok: false, reason: "offline" };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
        signal: controller.signal,
      });
      if (response.status === 429) return { ok: false, reason: "too_many" };
      if (response.status >= 400 && response.status < 500) return { ok: false, reason: "rejected" };
      const json = (await response.json().catch(() => null)) as { ok?: boolean; folio?: string } | null;
      if (response.ok && json?.ok) return { ok: true, folio: json.folio };
    } catch {
      // Sin red o sin respuesta a tiempo: se reintenta.
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, reason: isOnline() ? "failed" : "offline" };
}
