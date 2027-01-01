import { NextResponse } from "next/server";
import { Resend } from "resend";

import { canSendToMeta, isPreview, requestHost } from "@/lib/environment";
import { folioFor, leadId } from "@/lib/folio";
import { imperpreLeadSchema, leadSummary, type ImperpreLead } from "@/lib/lead";
import { hasLeadWebhook, sendLeadWebhook } from "@/lib/lead-webhook";
import { fbcFrom, hasMetaCapi, readCookie, sendMetaEvents, type MetaEvent } from "@/lib/meta-capi";
import { qualify } from "@/lib/qualification";
import { checkRateLimit } from "@/lib/rate-limit";

// Registro de solicitudes de revisión de Imperpre. Solo responde ok:true si la solicitud quedó guardada:
// en la hoja (LEAD_WEBHOOK_URL) o, si la hoja falla o no existe, en el correo de respaldo (Resend, opcional).
// Si no quedó en ningún lado responde error y el formulario reintenta y ofrece WhatsApp.
// El filtro (lib/qualification) se vuelve a aplicar aquí: lo descartado no se guarda, no avisa y no llega a Meta.
// El evento Lead a Meta se manda después de guardar, solo si la solicitud está calificada, desde el dominio publicado
// y con permiso de medición.

export const maxDuration = 60;

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function getIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

// Bloquea envíos desde páginas de otros dominios. No sustituye al límite por IP: un script puede omitir Origin.
function foreignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  try {
    return new URL(origin).hostname.toLowerCase() !== requestHost(request);
  } catch {
    return true;
  }
}

async function emailBackup(lead: ImperpreLead, id: string, receivedAt: string, note: string): Promise<boolean> {
  const to = process.env.LEAD_TO_EMAIL || process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!resend || !to || !from) return false;
  try {
    const r = await resend.emails.send({
      from,
      to: [to],
      subject: `${note}Imperpre · solicitud de revisión · ${lead.company || lead.who}`,
      text: `Folio ${folioFor(id)}\n${leadSummary(lead, id, receivedAt)}`,
    });
    return !r.error;
  } catch {
    return false;
  }
}

async function sendLeadToMeta(event: MetaEvent): Promise<boolean> {
  // Repetir es seguro: Meta descarta el segundo por su event_id.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await sendMetaEvents([event]);
      return true;
    } catch (err) {
      console.error("[imperpre-lead] CAPI falló", event.user.externalId, attempt, String(err));
    }
  }
  return false;
}

export async function POST(request: Request) {
  if (foreignOrigin(request)) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  // Cada clic puede hacer hasta 3 intentos y los celulares comparten IP: el límite deja margen para recuperarse.
  const rateLimit = checkRateLimit(`lead:${getIp(request)}`, 20);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "too_many_requests" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const parsed = imperpreLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_lead" }, { status: 400 });
  }
  const lead = parsed.data;
  if (lead.website) return NextResponse.json({ ok: true, saved: [] });

  const status = qualify(lead);
  if (status === "descartada") {
    console.info("[imperpre-lead] descartada por el filtro", JSON.stringify({ size: lead.size, anuncio: lead.utm?.utm_content }));
    return NextResponse.json({ ok: false, error: "not_qualified" }, { status: 422 });
  }
  const pending = status === "por_confirmar";

  const id = leadId(lead.eventId);
  const folio = folioFor(id);
  const receivedAt = new Date().toISOString();
  const host = requestHost(request);
  // Sin datos personales en los registros del servidor.
  console.info("[imperpre-lead]", JSON.stringify({ id, receivedAt, size: lead.size, anuncio: lead.utm?.utm_content }));

  // Datos para la API de conversiones: solo con permiso de medición y en el dominio publicado.
  let meta: { e?: string; fbp?: string; fbc?: string; ip: string; ua?: string; url: string } | null = null;
  if (lead.consent && canSendToMeta(host)) {
    const cookies = request.headers.get("cookie");
    meta = {
      e: lead.eventId,
      fbp: readCookie(cookies, "_fbp"),
      fbc: fbcFrom(readCookie(cookies, "_fbc"), lead.utm?.fbclid),
      ip: getIp(request),
      ua: request.headers.get("user-agent")?.slice(0, 400) || undefined,
      url: `https://${host}${lead.page || "/es"}`,
    };
  }

  const saved: string[] = [];
  let duplicate = false;
  if (hasLeadWebhook()) {
    const site = isPreview() ? "PRUEBA Imperpre" : "Imperpre";
    const tag = pending ? "[POR CONFIRMAR] " : "";
    const utm = lead.utm ? Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(" ") : "";
    try {
      const result = await sendLeadWebhook({
        site,
        subject: `${tag}${site} · solicitud de revisión · ${lead.company || lead.who}`,
        text: `Folio ${folio}\n${leadSummary(lead, id, receivedAt)}`,
        replyTo: lead.email || undefined,
        fields: {
          empresa: lead.company || "",
          contacto: lead.who,
          correo: lead.email || "",
          telefono: lead.phone || "",
          tipo: lead.propertyType || "",
          ubicacion: lead.municipality || "",
          superficie: lead.size || "",
          detalle: [lead.roof ? `Azotea: ${lead.roof}` : "", lead.active ? `Goteras: ${lead.active}` : "", "Confirmar por WhatsApp o llamada"]
            .filter(Boolean)
            .join(" · "),
          fueraDeAlcance: pending ? "por confirmar" : "no",
          pagina: lead.page || "",
          utm,
          id,
          datosMeta: meta ? JSON.stringify(meta) : "",
        },
      });
      duplicate = result.duplicate;
      saved.push("sheet");
    } catch (err) {
      console.error("[ALERTA][imperpre-lead] no se guardó en la hoja", id, String(err));
    }
  }
  if (!saved.length && (await emailBackup(lead, id, receivedAt, `${hasLeadWebhook() ? "[NO QUEDÓ EN LA HOJA] " : ""}${pending ? "[POR CONFIRMAR] " : ""}`))) {
    saved.push("email");
  }
  if (!saved.length) {
    console.error("[ALERTA][imperpre-lead] solicitud NO guardada", id);
    return NextResponse.json({ ok: false, error: "storage_unavailable" }, { status: 503 });
  }

  if (!pending && meta && hasMetaCapi()) {
    const sent = await sendLeadToMeta({
      eventName: "Lead",
      eventId: lead.eventId,
      sourceUrl: meta.url,
      user: { ip: meta.ip, userAgent: meta.ua, fbp: meta.fbp, fbc: meta.fbc, phone: lead.phone || undefined, email: lead.email || undefined, externalId: id },
      customData: { content_name: "valoracion" },
    });
    if (sent) saved.push("meta");
  }

  return NextResponse.json({ ok: true, id, folio, saved, duplicate, qualified: !pending });
}
