"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { newEventId } from "@/lib/analytics";
import { captureFbclid, currentFbclid, writeFbcCookie } from "@/lib/meta-click";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  disablePushState?: boolean;
  queue?: unknown[];
  push?: unknown;
  loaded?: boolean;
  version?: string;
};

// Carga el Pixel con el mismo código de arranque de Meta (cola fbq + fbevents.js), una sola vez por página.
function loadPixel(pixelId: string) {
  const w = window as unknown as { fbq?: Fbq; _fbq?: Fbq };
  if (w.fbq) return;
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args);
    else n.queue!.push(args);
  } as Fbq;
  w.fbq = n;
  if (!w._fbq) w._fbq = n;
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [];
  // Sin esto, el Pixel manda por su cuenta otro PageView (sin event_id) en cada cambio de ruta de Next.js, además del
  // nuestro. Esa copia no se puede juntar con la del servidor y Meta cuenta la visita dos veces.
  n.disablePushState = true;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  n("init", pixelId);
}

// Una visita: PageView del Pixel en el navegador y el mismo PageView desde el servidor, con el mismo event_id para que
// Meta la cuente una vez. El aviso al servidor espera un momento para que el Pixel alcance a escribir la cookie _fbp.
function trackPageView() {
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  const eventId = newEventId();
  fbq?.("track", "PageView", {}, { eventID: eventId });
  const payload = JSON.stringify({ eventId, path: window.location.pathname, fbclid: currentFbclid() });
  window.setTimeout(() => {
    fetch("/api/meta/pageview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  }, 1500);
}

// Vistas previas y desarrollo no cargan el Pixel: sus visitas y pruebas no deben contar en los anuncios.
function isMeasuredHost(): boolean {
  return window.location.hostname === "imperpre.cmfita.com";
}

// Pixel de Meta de Imperpre. Se carga en cada visita, sin esperar a que el visitante pulse un botón del aviso:
// así Meta cuenta todas las visitas que llegan de los anuncios. El aviso de cookies solo informa.
export function MetaPixel({ pixelId }: { pixelId: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pixelId || !isMeasuredHost()) return;
    // Clic del anuncio (fbclid) de la URL de llegada, guardado también en la cookie _fbc.
    captureFbclid();
    writeFbcCookie();
    loadPixel(pixelId);
  }, [pixelId]);

  // Primera vista y cada cambio de ruta.
  useEffect(() => {
    if (!pixelId || !pathname || !isMeasuredHost()) return;
    trackPageView();
  }, [pixelId, pathname]);

  return null;
}
