import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { hasMetaCapi } from "@/lib/meta-capi";
import { syncQualifiedLeads } from "@/lib/qualified-leads";
import { checkRateLimit } from "@/lib/rate-limit";

// Avisa a Meta de las etapas comerciales anotadas en la hoja. Lo llama el cron diario de Vercel, que manda
// «Authorization: Bearer $CRON_SECRET». Sin CRON_SECRET configurado el endpoint no hace nada.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(header: string | null, secret: string): boolean {
  const digest = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(header ?? ""), digest(`Bearer ${secret}`));
}

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!checkRateLimit(`calificados:${ip}`).allowed) {
    return NextResponse.json({ ok: false, error: "too_many_requests" }, { status: 429 });
  }
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("[ALERTA][calificados] falta CRON_SECRET");
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  if (!authorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (!webhook || !hasMetaCapi() || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")) {
    return NextResponse.json({ ok: true, skipped: "sin configurar" });
  }
  try {
    // Transmitir exige autorización explícita: META_ETAPAS_ENVIAR=1. Sin ella solo se lista lo pendiente.
    const result = await syncQualifiedLeads(webhook, { send: process.env.META_ETAPAS_ENVIAR === "1" });
    console.info("[calificados]", JSON.stringify(result));
    return NextResponse.json({ ok: result.failed === 0, ...result }, { status: result.failed ? 502 : 200 });
  } catch (err) {
    console.error("[ALERTA][calificados] falló", String(err));
    return NextResponse.json({ ok: false, error: "sync_failed" }, { status: 502 });
  }
}
