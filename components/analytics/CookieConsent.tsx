"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/types/content";

export const ANALYTICS_CONSENT_KEY = "fita-analytics-consent";
// Evento para volver a mostrar el aviso (p. ej. «Preferencias de cookies» en el pie).
export const OPEN_CONSENT_EVENT = "analytics-consent-open";
// Imperpre: el aviso es solo informativo; esta clave recuerda que el visitante ya lo cerró.
const NOTICE_SEEN_KEY = "imperpre-cookie-notice-seen";

// La decisión guardada se lee como fuente externa (localStorage); en el servidor no hay decisión y el aviso no se pinta.
const subscribe = (onChange: () => void) => {
  window.addEventListener("analytics-consent-change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("analytics-consent-change", onChange);
    window.removeEventListener("storage", onChange);
  };
};
const readConsent = () => {
  try {
    return window.localStorage.getItem(ANALYTICS_CONSENT_KEY) ?? "";
  } catch {
    return "";
  }
};

// ads: en Imperpre la medición (Google Analytics y Pixel de Meta) corre en todas las visitas y el aviso solo informa.
// En el resto del sitio el visitante sigue eligiendo aceptar o rechazar.
export function CookieConsent({ locale, ads = false }: { locale: Locale; ads?: boolean }) {
  if (ads) return <MeasurementNotice locale={locale} />;
  return <ConsentBanner locale={locale} />;
}

const NOTICE_EVENT = "imperpre-notice-change";
const subscribeSeen = (onChange: () => void) => {
  window.addEventListener(NOTICE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(NOTICE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};
const readSeen = () => {
  try {
    return window.localStorage.getItem(NOTICE_SEEN_KEY) ?? "";
  } catch {
    return "";
  }
};

function MeasurementNotice({ locale }: { locale: Locale }) {
  const seen = useSyncExternalStore(subscribeSeen, readSeen, () => "server");
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    // Google Analytics y el resto de la medición leen esta bandera; en Imperpre queda activa en cada visita.
    try {
      if (window.localStorage.getItem(ANALYTICS_CONSENT_KEY) !== "granted") {
        window.localStorage.setItem(ANALYTICS_CONSENT_KEY, "granted");
        window.dispatchEvent(new CustomEvent("analytics-consent-change", { detail: "granted" }));
      }
    } catch {
      // Sin almacenamiento local, el Pixel igual se carga; solo Google Analytics se queda sin medir.
    }
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  const visible = reopened || (seen !== "server" && seen !== "1");
  if (!visible) return null;

  const copy = locale === "es"
    ? {
        title: "Usamos cookies de Google Analytics y del Pixel de Meta para medir visitas, solicitudes y anuncios.",
        ok: "Entendido",
        more: "Aviso de privacidad",
      }
    : {
        title: "We use Google Analytics and Meta Pixel cookies to measure visits, requests and ads.",
        ok: "Got it",
        more: "Privacy notice",
      };

  const close = () => {
    try {
      window.localStorage.setItem(NOTICE_SEEN_KEY, "1");
    } catch {
      // Sin almacenamiento el aviso vuelve a salir en la próxima visita; no pasa nada más.
    }
    window.dispatchEvent(new Event(NOTICE_EVENT));
    setReopened(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-industrial-700 bg-industrial-950/95 backdrop-blur p-4 shadow-2xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="max-w-3xl text-sm text-industrial-300">
          {copy.title}{" "}
          <Link href="/privacidad" className="text-steel-light underline underline-offset-4">
            {copy.more}
          </Link>
        </p>
        <div className="flex gap-3">
          <Button variant="metallic" size="sm" onClick={close}>
            {copy.ok}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ConsentBanner({ locale }: { locale: Locale }) {
  const stored = useSyncExternalStore(subscribe, readConsent, () => "server");
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  const visible = reopened || (stored !== "server" && stored !== "granted" && stored !== "denied");
  if (!visible) {
    return null;
  }

  const copy = locale === "es"
    ? {
        title: "Usamos analytics para medir solicitudes y rendimiento.",
        accept: "Aceptar",
        reject: "Rechazar",
        more: "Política de cookies",
      }
    : {
        title: "We use analytics to measure requests and performance.",
        accept: "Accept",
        reject: "Reject",
        more: "Cookie policy",
      };

  const updateConsent = (value: "granted" | "denied") => {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
    window.dispatchEvent(new CustomEvent("analytics-consent-change", { detail: value }));
    setReopened(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-industrial-700 bg-industrial-950/95 backdrop-blur p-4 shadow-2xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="max-w-3xl text-sm text-industrial-300">
          {copy.title} {" "}
          <Link href="/cookies" className="text-steel-light underline underline-offset-4">
            {copy.more}
          </Link>
        </p>
        <div className="flex gap-3">
          <Button variant="outline" size="sm" onClick={() => updateConsent("denied")}>
            {copy.reject}
          </Button>
          <Button variant="metallic" size="sm" onClick={() => updateConsent("granted")}>
            {copy.accept}
          </Button>
        </div>
      </div>
    </div>
  );
}
