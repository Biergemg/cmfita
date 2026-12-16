import { NextResponse } from "next/server";

import { hasMetaCapi } from "@/lib/meta-capi";
import { syncQualifiedLeads } from "@/lib/qualified-leads";
import { checkRateLimit } from "@/lib/rate-limit";

// Avisa a Meta de las solicitudes que se marcaron como calificadas en la hoja. Lo llama el cron diario de Vercel.
// No necesita clave propia: solo manda filas ya marcadas y no enviadas, no devuelve datos y repetirlo no duplica nada.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!checkRateLimit(`calificados:${ip}`).allowed) {
    return NextResponse.json({ ok: false, error: "too_many_requests" }, { status: 429 });
  }
  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (!webhook || !hasMetaCapi()) return NextResponse.json({ ok: true, skipped: "sin configurar" });
  try {
    const result = await syncQualifiedLeads(webhook);
    console.info("[calificados]", JSON.stringify(result));
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[calificados] falló", String(err));
    return NextResponse.json({ ok: false, error: "sync_failed" }, { status: 502 });
  }
}
