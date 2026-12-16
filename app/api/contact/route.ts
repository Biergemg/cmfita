import { NextResponse } from "next/server";
import { Resend } from "resend";

import { contactFormSchema } from "@/lib/contact";
import { hasLeadWebhook, sendLeadWebhook } from "@/lib/lead-webhook";
import { checkRateLimit } from "@/lib/rate-limit";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

function getIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(getIp(request));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  try {
    const body = await request.json();
    const parsed = contactFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid form submission.", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;

    if (data.website) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const id = crypto.randomUUID().slice(0, 8);
    const subject = `FITA lead · ${data.projectType} · ${data.company}`;
    const text = [
      `Name: ${data.name}`,
      `Company: ${data.company}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone}`,
      `Project type: ${data.projectType}`,
      `Budget: ${data.budget || "N/A"}`,
      `Timeline: ${data.timeline || "N/A"}`,
      `Location: ${data.location || "N/A"}`,
      `Locale: ${data.locale}`,
      `Id: ${id}`,
      "",
      data.message,
    ].join("\n");
    console.info("[fita-lead]", JSON.stringify({ id, company: data.company, projectType: data.projectType, locale: data.locale }));

    // Primero el receptor de la hoja (guarda la fila y avisa a Gmail). Resend solo si no hay receptor.
    if (hasLeadWebhook()) {
      try {
        await sendLeadWebhook({
          site: "FITA",
          subject,
          text,
          replyTo: data.email,
          fields: {
            empresa: data.company,
            contacto: data.name,
            correo: data.email,
            telefono: data.phone,
            tipo: data.projectType,
            ubicacion: data.location || "",
            detalle: [data.message, data.budget ? `Presupuesto: ${data.budget}` : "", data.timeline ? `Plazo: ${data.timeline}` : ""]
              .filter(Boolean)
              .join(" · "),
            pagina: `cmfita.com (${data.locale})`,
            id,
          },
        });
        return NextResponse.json({ ok: true });
      } catch (error) {
        console.error("[fita-lead] el receptor de la hoja falló", id, String(error));
        if (!resend) throw error;
      }
    }

    if (!resend || !process.env.CONTACT_TO_EMAIL || !process.env.CONTACT_FROM_EMAIL) {
      return NextResponse.json(
        { ok: false, error: "Contact service is not configured." },
        { status: 500 },
      );
    }

    const sent = await resend.emails.send({
      from: process.env.CONTACT_FROM_EMAIL,
      to: [process.env.CONTACT_TO_EMAIL],
      replyTo: data.email,
      subject,
      text,
    });
    if (sent.error) throw new Error(sent.error.message);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unexpected error while sending the request." },
      { status: 500 },
    );
  }
}
