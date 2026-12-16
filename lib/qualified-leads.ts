import { sendMetaEvents, type MetaEvent } from "@/lib/meta-capi";

// Solicitudes de Imperpre que Gustavo marca en la hoja (columna «Calificado») se avisan a Meta como evento propio,
// para que los anuncios aprendan qué perfil sí sirve. Lo corre una vez al día el cron de Vercel (vercel.json).
// El receptor de Apps Script entrega las filas marcadas y aún no enviadas, y anota el resultado en «Enviado a Meta».

export type PendingRow = { row: number; id: string; calificado: string; telefono?: string; datosMeta?: string };
export type RowResult = { row: number; id: string; status: string };

type MetaData = { fbp?: string; fbc?: string; ip?: string; ua?: string; url?: string };

// «Sí, calificado» → ProspectoCalificado; «Cerrado» o «Ganado» → ClienteCerrado; «No…» → no se manda.
export function eventFor(calificado: string): "ProspectoCalificado" | "ClienteCerrado" | null {
  const v = calificado.trim().toLowerCase();
  if (!v || v.startsWith("no")) return null;
  if (/cerrad|ganad|cliente|vendid/.test(v)) return "ClienteCerrado";
  return "ProspectoCalificado";
}

export function toMetaEvent(r: PendingRow): { event?: MetaEvent; status?: string } {
  const name = eventFor(r.calificado);
  if (!name) return { status: "no calificado: no se manda" };
  let meta: MetaData | null = null;
  try {
    meta = r.datosMeta ? (JSON.parse(r.datosMeta) as MetaData) : null;
  } catch {
    meta = null;
  }
  if (!meta) return { status: "sin permiso de medición del visitante: no se manda" };
  return {
    event: {
      eventName: name,
      eventId: `${name}-${r.id}`,
      sourceUrl: meta.url,
      user: { ip: meta.ip, userAgent: meta.ua, fbp: meta.fbp, fbc: meta.fbc, phone: r.telefono, externalId: r.id },
      customData: { content_name: "valoracion", lead_status: r.calificado.slice(0, 60) },
    },
  };
}

async function callReceiver(url: string, init?: RequestInit) {
  const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000), ...init });
  if (!response.ok) throw new Error(`receptor ${response.status}`);
  const json = (await response.json().catch(() => null)) as { ok?: boolean; rows?: PendingRow[]; error?: string } | null;
  if (!json?.ok) throw new Error(`receptor rechazó: ${json?.error ?? "sin respuesta"}`);
  return json;
}

export async function syncQualifiedLeads(webhookUrl: string): Promise<{ pending: number; sent: number; skipped: number }> {
  const sep = webhookUrl.includes("?") ? "&" : "?";
  const { rows = [] } = await callReceiver(`${webhookUrl}${sep}action=pending`);
  const results: RowResult[] = [];
  let sent = 0;
  for (const r of rows.slice(0, 200)) {
    const { event, status } = toMetaEvent(r);
    if (!event) {
      results.push({ row: r.row, id: r.id, status: status! });
      continue;
    }
    try {
      await sendMetaEvents([event]);
      sent += 1;
      results.push({ row: r.row, id: r.id, status: `enviado como ${event.eventName}` });
    } catch (err) {
      // Sin marcar: se vuelve a intentar al día siguiente.
      console.error("[calificados] Meta rechazó", r.id, String(err));
    }
  }
  if (results.length) {
    await callReceiver(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markMeta", results }),
    });
  }
  return { pending: rows.length, sent, skipped: results.length - sent };
}
