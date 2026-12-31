// Separa producción de vistas previas y desarrollo para no contaminar la medición ni la hoja.
export const PRODUCTION_HOST = "imperpre.cmfita.com";

export function requestHost(request: Request): string {
  return (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(":")[0]!.toLowerCase();
}

// Solo el dominio publicado, en un despliegue de producción, manda eventos a Meta.
export function canSendToMeta(host: string): boolean {
  return host === PRODUCTION_HOST && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");
}

export function isPreview(): boolean {
  return process.env.VERCEL_ENV === "preview";
}
