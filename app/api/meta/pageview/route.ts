import { NextResponse } from "next/server";
import { z } from "zod";

import { canSendToMeta, PRODUCTION_HOST, requestHost } from "@/lib/environment";
import { cleanFbclid } from "@/lib/meta-click";
import { fbcFrom, hasMetaCapi, readCookie, sendMetaEvents } from "@/lib/meta-capi";

// Visita a la landing de Imperpre mandada a Meta desde el servidor (API de conversiones), además del PageView del Pixel.
// Así la visita llega aunque un bloqueador frene el Pixel en el navegador. Lleva el mismo event_id que el PageView del
// Pixel, para que Meta la cuente una sola vez. Solo se manda desde el dominio publicado (no desde vistas previas) y
// no se manda para robots evidentes.

const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|facebot|headless|lighthouse|preview|python|curl|wget/i;

const schema = z.object({
  eventId: z.string().min(8).max(80),
  path: z.string().max(300).optional(),
  fbclid: z.string().optional(),
});

function getIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const host = requestHost(request);
  const ua = request.headers.get("user-agent")?.slice(0, 400) || "";
  if (!canSendToMeta(host) || !ua || BOT_UA.test(ua) || !hasMetaCapi()) {
    return NextResponse.json({ ok: true, sent: false });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { eventId, path, fbclid } = parsed.data;

  const cookies = request.headers.get("cookie");
  const safePath = path && path.startsWith("/") ? path : "/es";
  try {
    await sendMetaEvents([
      {
        eventName: "PageView",
        eventId,
        sourceUrl: `https://${PRODUCTION_HOST}${safePath}`,
        user: {
          ip: getIp(request),
          userAgent: ua,
          fbp: readCookie(cookies, "_fbp"),
          fbc: fbcFrom(readCookie(cookies, "_fbc"), cleanFbclid(fbclid)),
        },
      },
    ]);
    return NextResponse.json({ ok: true, sent: true });
  } catch (error) {
    console.error("[imperpre-pageview] meta falló", String(error));
    return NextResponse.json({ ok: true, sent: false });
  }
}
