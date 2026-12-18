"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";

import { ANALYTICS_CONSENT_KEY } from "@/components/analytics/CookieConsent";
import { captureFbclid, writeFbcCookie } from "@/lib/meta-click";

type Fbq = (...args: unknown[]) => void;

function getFbq(): Fbq | undefined {
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  return typeof fbq === "function" ? fbq : undefined;
}

// Pixel de Meta de Imperpre. Solo se carga después de que el visitante acepta la medición en el aviso de cookies
// (misma decisión que Google Analytics). Si la revoca, el Pixel deja de enviar datos en esta misma sesión.
export function MetaPixel({ pixelId }: { pixelId: string }) {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    // Clic del anuncio (fbclid) de la URL de llegada; la cookie _fbc solo se escribe con permiso.
    captureFbclid();
    const syncConsent = () => {
      let granted = false;
      try {
        granted = window.localStorage.getItem(ANALYTICS_CONSENT_KEY) === "granted";
      } catch {
        granted = false;
      }
      if (granted) writeFbcCookie();
      getFbq()?.("consent", granted ? "grant" : "revoke");
      setEnabled(granted);
    };

    syncConsent();
    window.addEventListener("analytics-consent-change", syncConsent);
    return () => window.removeEventListener("analytics-consent-change", syncConsent);
  }, []);

  // La primera vista la envía el script de arranque; las siguientes, cada cambio de ruta.
  useEffect(() => {
    if (!enabled || !pathname) return;
    if (lastPath.current === null) {
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    getFbq()?.("track", "PageView");
  }, [enabled, pathname]);

  if (!pixelId || !enabled) {
    return null;
  }

  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
        n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
        document,'script','https://connect.facebook.net/en_US/fbevents.js');
        fbq('consent', 'grant');
        fbq('init', '${pixelId}');
        fbq('track', 'PageView');
      `}
    </Script>
  );
}
