import { sendMetaEvents, type MetaEvent } from "@/lib/meta-capi";

// Etapas comerciales de Imperpre que se avisan a Meta. Se capturan en la hoja con su fecha real; el cron diario de Vercel
// manda las que falten. Cita confirmada, reporte, propuesta y cobro quedan solo como métricas internas en la hoja.
//   ProspectoCalificado: «Calificado el», o «Calificado» = «Sí…»
//   VisitaRealizada:     «Visita realizada»
//   ClienteCerrado:      «Contrato cerrado» (o «Calificado» = «Cerrado…»), con «Importe contratado» como valor
// «No calificado» detiene todos los avisos de esa fila.

export type StageRow = {
  row: number;
  id: string;
  telefono?: string;
  datosMeta?: string;
  calificado?: string;
  calificadoEl?: string;
  visita?: string;
  cierre?: string;
  importe?: string;
  enviados?: string; // bitácora «Evento: fecha estado; …»
  enviadoMeta?: string; // columna anterior, para no repetir lo ya enviado
};
export type StageResult = { row: number; id: string; event: string; status: string };
export type StageName = "ProspectoCalificado" | "VisitaRealizada" | "ClienteCerrado";

type MetaData = { fbp?: string; fbc?: string; ip?: string; ua?: string; url?: string };

const MONTERREY_OFFSET = "-06:00";
// Meta rechaza eventos con más de 7 días; se deja un margen.
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60 - 3600;

// Acepta 2027-01-05, 2027-01-05 13:00, 5/1/2027 y 05/01/2027 13:00 (día/mes/año), en hora de Monterrey.
export function parseStageDate(raw: string, now = Date.now()): number | "invalid" | "future" {
  const v = raw.trim();
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  let parts: [number, number, number, string?, string?] | null = m ? [+m[1]!, +m[2]!, +m[3]!, m[4], m[5]] : null;
  if (!parts) {
    m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/);
    if (m) parts = [+m[3]!, +m[2]!, +m[1]!, m[4], m[5]];
  }
  if (!parts) return "invalid";
  const [y, mo, d, hh, mm] = parts;
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return "invalid";
  const pad = (n: number) => String(n).padStart(2, "0");
  const at = (h: number, min: number) => Date.parse(`${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(min)}:00${MONTERREY_OFFSET}`);
  let time = at(hh === undefined ? 12 : +hh, mm === undefined ? 0 : +mm);
  if (Number.isNaN(time)) return "invalid";
  // Fecha sin hora capturada el mismo día por la mañana.
  if (hh === undefined && time > now && at(0, 0) <= now) time = now;
  if (time > now + 5 * 60 * 1000) return "future";
  return Math.floor(Math.min(time, now) / 1000);
}

export function parseAmount(raw: string | undefined): number | undefined {
  const cleaned = String(raw ?? "").replace(/[$,\s]|MXN/gi, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return undefined;
  const n = Number(cleaned);
  return n > 0 ? n : undefined;
}

function alreadySent(row: StageRow, name: StageName): boolean {
  return (row.enviados ?? "").includes(`${name}:`) || (row.enviadoMeta ?? "").includes(`enviado como ${name}`);
}

export type Planned = { event?: MetaEvent; result?: StageResult; problem?: string };

export function planRow(row: StageRow, now = Date.now()): Planned[] {
  const flag = (row.calificado ?? "").trim().toLowerCase();
  if (flag.startsWith("no")) return [];
  const closed = /cerrad|ganad|cliente|vendid/.test(flag);
  const stages: Array<{ name: StageName; date: string; marked: boolean }> = [
    { name: "ProspectoCalificado", date: row.calificadoEl ?? "", marked: !closed && flag !== "" },
    { name: "VisitaRealizada", date: row.visita ?? "", marked: false },
    { name: "ClienteCerrado", date: row.cierre ?? "", marked: closed },
  ];

  let meta: MetaData | null = null;
  try {
    meta = row.datosMeta ? (JSON.parse(row.datosMeta) as MetaData) : null;
  } catch {
    meta = null;
  }

  const out: Planned[] = [];
  for (const stage of stages) {
    const date = stage.date.trim();
    if ((!date && !stage.marked) || alreadySent(row, stage.name)) continue;
    const result = (status: string): Planned => ({ result: { row: row.row, id: row.id, event: stage.name, status } });
    if (!meta) {
      out.push(result("sin permiso de medición: no se manda"));
      continue;
    }
    let eventTime: number | undefined;
    if (date) {
      const parsed = parseStageDate(date, now);
      if (parsed === "invalid") {
        out.push({ problem: `fila ${row.row}: fecha no válida en ${stage.name}` });
        continue;
      }
      if (parsed === "future") continue;
      if (now / 1000 - parsed > MAX_AGE_SECONDS) {
        out.push(result("más de 7 días: Meta no lo acepta"));
        continue;
      }
      eventTime = parsed;
    } else if (stage.name === "ClienteCerrado") {
      out.push({ problem: `fila ${row.row}: falta la fecha en «Contrato cerrado»` });
      continue;
    }
    const value = stage.name === "ClienteCerrado" ? parseAmount(row.importe) : undefined;
    out.push({
      result: { row: row.row, id: row.id, event: stage.name, status: "enviado" },
      event: {
        eventName: stage.name,
        eventId: `${stage.name}-${row.id}`,
        eventTime,
        sourceUrl: meta.url,
        user: { ip: meta.ip, userAgent: meta.ua, fbp: meta.fbp, fbc: meta.fbc, phone: row.telefono, externalId: row.id },
        customData: { content_name: "valoracion", ...(value ? { value, currency: "MXN" } : {}) },
      },
    });
  }
  return out;
}

async function callReceiver(url: string, init?: RequestInit) {
  const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000), ...init });
  if (!response.ok) throw new Error(`receptor ${response.status}`);
  const json = (await response.json().catch(() => null)) as { ok?: boolean; version?: number; rows?: StageRow[]; error?: string } | null;
  if (!json?.ok) throw new Error(`receptor rechazó: ${json?.error ?? "sin respuesta"}`);
  return json;
}

export type PendingEvent = { eventId: string; eventName: string; eventTime?: number };
export type SyncSummary = { rows: number; sent: number; skipped: number; failed: number; problems: string[]; dryRun?: boolean; pending?: PendingEvent[] };

// Sin «send» solo lista lo que mandaría: no transmite a Meta ni anota nada en la hoja.
export async function syncQualifiedLeads(webhookUrl: string, { send = false }: { send?: boolean } = {}): Promise<SyncSummary> {
  const sep = webhookUrl.includes("?") ? "&" : "?";
  const answer = await callReceiver(`${webhookUrl}${sep}action=stages`);
  if (answer.version !== 2) throw new Error("receptor desactualizado: falta publicar apps-script/receptor.gs");
  const rows = answer.rows ?? [];
  const summary: SyncSummary = { rows: rows.length, sent: 0, skipped: 0, failed: 0, problems: [] };
  const mark = (results: StageResult[]) =>
    callReceiver(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markStages", results }),
    });

  if (!send) {
    summary.dryRun = true;
    summary.pending = [];
    for (const row of rows) {
      for (const { event, problem } of planRow(row)) {
        if (problem) summary.problems.push(problem);
        else if (event) summary.pending.push({ eventId: event.eventId!, eventName: event.eventName, eventTime: event.eventTime });
      }
    }
    return summary;
  }

  let budget = 100;
  const skipped: StageResult[] = [];
  for (const row of rows) {
    for (const { event, result, problem } of planRow(row)) {
      if (problem) summary.problems.push(problem);
      else if (!event) skipped.push(result!);
      else if (budget > 0) {
        budget -= 1;
        try {
          await sendMetaEvents([event]);
          summary.sent += 1;
          // Se anota uno por uno: si algo se corta, lo ya enviado queda registrado.
          await mark([result!]);
        } catch (err) {
          summary.failed += 1;
          console.error("[ALERTA][calificados] falló", row.id, event.eventName, String(err));
        }
      }
    }
  }
  if (skipped.length) await mark(skipped);
  summary.skipped = skipped.length;
  return summary;
}
