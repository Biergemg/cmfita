import type { Metadata } from "next";
import Link from "next/link";

import { ImperpreNavbar } from "@/components/imperpre/Navbar";
import { ImperpreFooter } from "@/components/imperpre/Footer";
import { footerWhatsappMessage } from "@/components/imperpre/content";
import { contactEmail, contactPhone, getWhatsappUrl } from "@/lib/site";

// Página de agradecimiento después de solicitar la revisión técnica. No se indexa.
export const metadata: Metadata = {
  title: "Solicitud recibida | Imperpre",
  description: "Recibimos tu solicitud de revisión técnica de azotea.",
  robots: { index: false, follow: false },
};

export default function GraciasPage() {
  return (
    <>
      <ImperpreNavbar />
      <main id="main-content" className="min-h-screen bg-industrial-950 pt-24 pb-20">
        <div className="mx-auto max-w-2xl px-6">
          <p className="mb-2 text-xs uppercase tracking-[0.2em] text-industrial-500">Imperpre · Operado por FITA</p>
          <h1 className="mb-4 text-3xl font-bold text-steel-light md:text-4xl">Recibimos tu solicitud</h1>
          <p className="mb-6 text-base leading-relaxed text-industrial-300">
            Te llamaremos al teléfono que dejaste para confirmar la fecha de la visita. Si prefieres, también puedes escribirnos
            por WhatsApp.
          </p>
          <ol className="mb-8 ml-5 list-decimal space-y-2 text-sm leading-relaxed text-industrial-300">
            <li>Te llamamos para confirmar la fecha y la hora de la revisión.</li>
            <li>Visitamos el inmueble y revisamos la losa por arriba y por abajo.</li>
            <li>Te entregamos la Ficha de Hallazgos. Se queda en tu empresa, contrates o no.</li>
          </ol>
          <div className="flex flex-wrap gap-4 text-sm">
            <a
              className="rounded-sm bg-amber-400 px-5 py-3 font-semibold text-industrial-950"
              href={getWhatsappUrl(footerWhatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribir por WhatsApp
            </a>
            <Link className="px-5 py-3 text-industrial-300 underline" href="/es">
              Volver al inicio
            </Link>
          </div>
          <p className="mt-8 text-sm text-industrial-400">
            ¿Prefieres llamar o escribir un correo? <a href={`tel:${contactPhone.replace(/\s/g, "")}`}>{contactPhone}</a> ·{" "}
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </p>
        </div>
      </main>
      <ImperpreFooter />
    </>
  );
}
