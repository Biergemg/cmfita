import { NextResponse } from "next/server";
import { Resend } from "resend";

import { imperpreLeadSchema, leadSummary } from "@/lib/lead";
import { hasLeadWebhook, sendLeadWebhook } from "@/lib/lead-webhook";
import { checkRateLimit } from "@/lib/rate-limit";

// Registro de solicitudes de revisión de Imperpre. Se llama antes de abrir WhatsApp, para que ninguna solicitud dependa
// solo de que la persona envíe el mensaje. Destinos, cada uno activo solo si su variable de entorno existe:
// - Registro en los logs del servidor (siempre).
// - Correo con Resend: RESEND_API_KEY, CONTACT_FROM_EMAIL y LEAD_TO_EMAIL (o CONTACT_TO_EMAIL).
// - Webhook para guardar en una hoja de cálculo (por ejemplo, un Apps Script): LEAD_WEBHOOK_URL.
// Si ningún destino responde, la persona igual continúa a WhatsApp; la respuesta indica qué se guardó.

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function getIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(`lead:${getIp(request)}`);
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

  const id = crypto.randomUUID().slice(0, 8);
  const receivedAt = new Date().toISOString();
  const saved: string[] = ["log"];
  console.info("[imperpre-lead]", JSON.stringify({ id, receivedAt, ...lead }));

  const to = process.env.LEAD_TO_EMAIL || process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  const tasks: Array<Promise<void>> = [];

  // Con el receptor de la hoja configurado, él manda el aviso a Gmail; Resend queda solo como respaldo sin hoja.
  if (resend && to && from && !hasLeadWebhook()) {
    tasks.push(
      resend.emails
        .send({ from, to: [to], subject: `Imperpre · solicitud de revisión · ${lead.company}`, text: leadSummary(lead, id, receivedAt) })
        .then((r) => {
          if (r.error) throw new Error(r.error.message);
          saved.push("email");
        }),
    );
  }

  if (hasLeadWebhook()) {
    const utm = lead.utm ? Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(" ") : "";
    tasks.push(
      sendLeadWebhook({
        site: "Imperpre",
        subject: `Imperpre · solicitud de revisión · ${lead.company}`,
        text: leadSummary(lead, id, receivedAt),
        fields: {
          empresa: lead.company,
          contacto: lead.who,
          tipo: lead.propertyType || "",
          ubicacion: lead.municipality || "",
          superficie: lead.size || "",
          detalle: `Azotea: ${lead.roof || "N/D"} · Goteras: ${lead.active || "N/D"} · Sigue por WhatsApp`,
          fueraDeAlcance: lead.outOfScope ? "sí" : "no",
          pagina: lead.page || "",
          utm,
          id,
        },
      }).then(() => {
        saved.push("sheet", "gmail");
      }),
    );
  }

  const results = await Promise.allSettled(tasks);
  for (const r of results) if (r.status === "rejected") console.error("[imperpre-lead] destino falló", id, String(r.reason));

  return NextResponse.json({ ok: true, id, saved });
}
