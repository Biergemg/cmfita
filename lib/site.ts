import { routing } from "@/i18n/routing";

export const companyName = "Construcción y Mantenimientos FITA S.A. de C.V.";
export const legalIdentifier = "RFC: CMF140509C49";
export const productionSiteUrl = "https://cmfita.com";
export const imperpreProductionSiteUrl = "https://imperpre.cmfita.com";
export const defaultLocale = routing.defaultLocale;
export const supportedLocales = routing.locales;
export const contactEmail = "cmfitasadecv@gmail.com";
export const contactPhone = "+52 833 518 1171";
export const whatsappPhone = "+528335181171";
export const whatsappPrefillMessage =
  "Hola, estoy interesado en una visita técnica gratuita para mi plantel.";
export const siteTagline = "Empresa especializada en fabricación, instalación y construcción de infraestructura industrial e institucional.";
export const imperpreTagline =
  "Revisión y definición de solución para azoteas de losa de concreto y techos de lámina con filtraciones, desgaste o deterioro por humedad y exposición climática.";
export const imperpreSeo = {
  title: "Revisión técnica de azotea sin costo | Imperpre",
  description:
    "Revisión sin costo de azoteas de losa de concreto y techos de lámina de naves, bodegas, oficinas, edificios y casas de 100 a 300 m² en Tampico, Ciudad Madero y Altamira. Recibes una Ficha de Hallazgos con fotos por zona, contrates o no.",
  serviceName: "Revisión técnica de azotea sin costo",
  serviceDescription:
    "Revisión presencial de azoteas de losa de concreto y techos de lámina de negocios, instituciones y casas de 100 a 300 m², con Ficha de Hallazgos por zona y propuesta escrita cuando procede.",
  areas: ["Tampico", "Ciudad Madero", "Altamira"] as const,
};

export const postalAddress = {
  streetAddress: "Paseo de los Mexicas 126-D Col. 16 de Septiembre",
  addressLocality: "Ciudad Madero",
  addressRegion: "Tamaulipas",
  postalCode: "89512",
  addressCountry: "MX",
};

export function isImperpreHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const normalized = host.toLowerCase();
  if (normalized === "imperpre.cmfita.com" || normalized.startsWith("imperpre.")) return true;
  // Vistas previas de Vercel de ramas imperpre/*: su dirección de rama es cmfita-git-imperpre-…vercel.app.
  return normalized.endsWith(".vercel.app") && normalized.includes("-git-imperpre-");
}

export function getSiteUrl(): string | null {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    productionSiteUrl;

  const normalized = candidate.startsWith("http") ? candidate : `https://${candidate}`;
  return normalized.replace(/\/+$/, "");
}

export function getRuntimeSiteUrl(host?: string | null): string {
  if (host) return `https://${host}`;
  return getSiteUrl() ?? productionSiteUrl;
}

export function getLocalePath(locale: string): string {
  return `/${locale}`;
}

export function getLocalizedRoute(locale: string, route: string): string {
  return `${getLocalePath(locale)}${route}`;
}

export function getLocaleUrl(locale: string, route = ""): string | null {
  const siteUrl = getSiteUrl();
  if (!siteUrl) return null;
  return `${siteUrl}${getLocalePath(locale)}${route}`;
}

export function getLanguageAlternates(route = ""): Record<string, string> {
  return Object.fromEntries(supportedLocales.map((locale) => [locale, `${getLocalePath(locale)}${route}`]));
}

export function getWhatsappUrl(message = whatsappPrefillMessage): string {
  return `https://wa.me/${whatsappPhone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

// Pixel de Meta de Imperpre: conjunto de datos «IMPERMEABILIZACIÓN» del portfolio Ing. Gustavo Bierge.
// El identificador del Pixel es público (viaja en el código de la página); se puede cambiar con NEXT_PUBLIC_META_PIXEL_ID.
export { imperpreMetaPixelId } from "@/lib/meta-pixel-id";
