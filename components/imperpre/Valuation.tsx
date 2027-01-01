"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  fallbackWhatsappMessage,
  isFolio,
  missingAnswers,
  valuation,
  whatsappMessage,
} from "@/components/imperpre/content";
import styles from "@/components/imperpre/imperpre.module.css";
import { newEventId, trackLead } from "@/lib/analytics";
import { trackFunnel } from "@/lib/funnel";
import { captureFbclid, currentFbclid, writeFbcCookie } from "@/lib/meta-click";
import { contactEmail, contactPhone, getWhatsappUrl } from "@/lib/site";
import { PROPERTY_TYPES, ROOFS, SIZES, isRejected, qualify } from "@/lib/qualification";
import { submitLead } from "@/lib/submit-lead";

// Solicitud de revisión en dos pasos: primero el filtro (inmueble, losa, superficie) y solo si pasa, los datos de contacto.
// Solo las solicitudes calificadas cuentan como conversión (Pixel y GA4); las pendientes de confirmar no.
// Solo cuando el servidor confirma que quedó guardada se cuenta la conversión, se abre WhatsApp con el folio y se pasa a
// la página de gracias. Si falla, se reintenta y se ofrece mandar los datos por WhatsApp.
// Si falta un dato, se indica cuál y no se envía. Antes del formulario no hay WhatsApp.
const DRAFT_KEY = "imperpre-solicitud";
type Draft = {
  propertyType?: string;
  roof?: string;
  active?: string;
  size: string | undefined;
  company: string;
  who: string;
  phone: string;
  email: string;
  attempt: { key: string; eventId: string } | null;
};

function readDraft(): Draft | null {
  try {
    return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
  } catch {
    return null;
  }
}

function writeDraft(draft: Draft | null): void {
  try {
    if (draft) window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Sin almacenamiento el formulario funciona igual.
  }
}

export function Valuation() {
  const [propertyType, setPropertyType] = useState<string>();
  const [roof, setRoof] = useState<string>();
  const [active, setActive] = useState<string>();
  const [size, setSize] = useState<string>();
  const [company, setCompany] = useState("");
  const [who, setWho] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<keyof typeof valuation.errors>();
  const errRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  // Mismo id mientras los datos no cambien: reintentar no crea otra solicitud.
  const attempt = useRef<{ key: string; eventId: string } | null>(null);
  const started = useRef(false);
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);

  // Borrador de esta pestaña: si se recarga a medio fallo, no se pierden los datos ni cambia el id del envío.
  useEffect(() => {
    const saved = readDraft();
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      // Un borrador de la versión anterior puede traer opciones que ya no existen.
      const known = (list: readonly string[], v?: string) => (v && list.includes(v) ? v : undefined);
      setPropertyType(known(PROPERTY_TYPES, saved.propertyType));
      setRoof(known(ROOFS, saved.roof));
      setActive(saved.active);
      setSize(known(SIZES, saved.size));
      setCompany(saved.company);
      setWho(saved.who);
      setPhone(saved.phone);
      setEmail(saved.email);
      attempt.current = saved.attempt;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Embudo: cuántos llegan a ver el formulario.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        trackFunnel("form_view");
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const input = { propertyType, roof, active, size, company: company.trim(), who: who.trim(), phone: phone.trim(), email: email.trim() };
  const missing = missingAnswers(input);
  const rejected = isRejected(input);
  const answered = Boolean(propertyType && roof && size);
  const open = answered && !rejected;
  const status = qualify(input);
  const isMissing = (id: string) => (tried && missing.some((m) => m.id === id) ? true : undefined);

  useEffect(() => {
    if (propertyType || roof || active || size || company || who || phone || email)
      writeDraft({ propertyType, roof, active, size, company, who, phone, email, attempt: attempt.current });
  }, [propertyType, roof, active, size, company, who, phone, email]);

  useEffect(() => {
    if (rejected) trackFunnel("form_disqualified");
  }, [rejected]);

  const onStart = () => {
    if (started.current) return;
    started.current = true;
    trackFunnel("form_start");
  };

  const onSend = async () => {
    if (sendingRef.current || !open) return;
    if (missing.length) {
      setTried(true);
      trackFunnel("form_invalid", missing.map((m) => m.id).join(","));
      requestAnimationFrame(() => errRef.current?.focus());
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setFailure(undefined);
    trackFunnel("form_submit");
    const utm: Record<string, string> = {};
    new URLSearchParams(window.location.search).forEach((v, k) => {
      if (k.startsWith("utm_")) utm[k] = v.slice(0, 200);
    });
    // Si la persona llegó por un anuncio y luego navegó, el clic sigue en memoria aunque ya no esté en la URL.
    const fbclid = captureFbclid() ?? currentFbclid();
    if (fbclid) utm.fbclid = fbclid;
    writeFbcCookie();
    const key = JSON.stringify(input);
    if (attempt.current?.key !== key) attempt.current = { key, eventId: newEventId() };
    // El mismo id va al Pixel y a la API de conversiones para que Meta cuente un solo Lead.
    const { eventId } = attempt.current;
    writeDraft({ propertyType, roof, active, size, company, who, phone, email, attempt: attempt.current });

    const result = await submitLead({ ...input, page: window.location.pathname, utm, eventId, consent: true });
    if (!result.ok) {
      sendingRef.current = false;
      setSending(false);
      setFailure(result.reason);
      trackFunnel("lead_save_failed", result.reason);
      requestAnimationFrame(() => errRef.current?.focus());
      return;
    }
    writeDraft(null);
    // Solo se cuenta la conversión cuando la solicitud quedó guardada y está calificada.
    const qualified = status === "calificada";
    if (qualified) trackLead("valoracion", eventId);
    trackFunnel("lead_saved");
    // Si el navegador bloquea la pestaña, la página de gracias tiene el mismo botón.
    window.open(getWhatsappUrl(whatsappMessage(result.folio)), "_blank", "noopener,noreferrer");
    const query = new URLSearchParams();
    if (isFolio(result.folio)) query.set("folio", result.folio);
    if (!qualified) query.set("revision", "1");
    router.push(query.size ? `/es/gracias?${query}` : "/es/gracias");
  };

  return (
    <section ref={sectionRef} id="valoracion" className={`${styles.valuation} ${styles.granule}`} aria-labelledby="imp-valoracion">
      <form className={styles.label} onSubmit={(e) => e.preventDefault()} onFocus={onStart} noValidate>
        <div>
          <div className={styles.lhead}>
            <Image src="/imperpre/fita-emblema-negro-sobre-blanco.png" alt="" width={96} height={96} />
            <span>
              Imperpre
              <br />
              Operado por FITA
            </span>
          </div>
          <h2 id="imp-valoracion" className={styles.h2}>
            {valuation.title}
          </h2>
          <p className={styles.lead} style={{ marginBottom: 24 }}>
            {valuation.intro}
          </p>

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{valuation.typeLegend}</legend>
            <div className={styles.seg}>
              {valuation.types.map((o, i) => (
                <span key={o} className={styles.opt}>
                  <input type="radio" name="imp-type" id={`imp-t-${i}`} checked={propertyType === o} onChange={() => setPropertyType(o)} />
                  <label htmlFor={`imp-t-${i}`}>{o}</label>
                </span>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{valuation.roofLegend}</legend>
            <div className={styles.seg}>
              {valuation.roofs.map((o, i) => (
                <span key={o} className={styles.opt}>
                  <input type="radio" name="imp-roof" id={`imp-r-${i}`} checked={roof === o} onChange={() => setRoof(o)} />
                  <label htmlFor={`imp-r-${i}`}>{o}</label>
                </span>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{valuation.sizeLegend}</legend>
            <div className={styles.seg}>
              {valuation.sizes.map((o, i) => (
                <span key={o} className={styles.opt}>
                  <input type="radio" name="imp-size" id={`imp-z-${i}`} checked={size === o} onChange={() => setSize(o)} />
                  <label htmlFor={`imp-z-${i}`}>{o}</label>
                </span>
              ))}
            </div>
          </fieldset>

          {rejected ? (
            <div className={styles.scopeNote} role="status">
              <h3>{valuation.rejectedTitle}</h3>
              <p>{valuation.rejected}</p>
            </div>
          ) : (
            <p className={styles.fine} role="status">
              {!answered ? valuation.stepNote : status === "por_confirmar" ? valuation.pendingNote : ""}
            </p>
          )}

          {open && (
            <>
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{valuation.situationLegend}</legend>
            <div className={styles.seg}>
              {valuation.situations.map((o, i) => (
                <span key={o} className={styles.opt}>
                  <input type="radio" name="imp-situation" id={`imp-s-${i}`} checked={active === o} onChange={() => setActive(o)} />
                  <label htmlFor={`imp-s-${i}`}>{o}</label>
                </span>
              ))}
            </div>
          </fieldset>

          <div className={styles.fields}>
            <div className={styles.field}>
              <label htmlFor="imp-company">{valuation.companyLabel}</label>
              <input
                id="imp-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                autoComplete="organization"
                placeholder={valuation.companyPlaceholder}
                aria-invalid={isMissing("imp-company")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="imp-who">{valuation.whoLabel}</label>
              <input
                id="imp-who"
                value={who}
                onChange={(e) => setWho(e.target.value)}
                autoComplete="name"
                placeholder={valuation.whoPlaceholder}
                required
                aria-invalid={isMissing("imp-who")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="imp-phone">{valuation.phoneLabel}</label>
              <input
                id="imp-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder={valuation.phonePlaceholder}
                required
                aria-invalid={isMissing("imp-phone")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="imp-email">{valuation.emailLabel}</label>
              <input
                id="imp-email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder={valuation.emailPlaceholder}
                aria-invalid={isMissing("imp-email")}
              />
            </div>
          </div>

          <div className={styles.incentive}>
            <h3>{valuation.incentiveTitle}</h3>
            <p>{valuation.incentive}</p>
          </div>
            </>
          )}
        </div>

        {open && (
        <div className={styles.preview}>
          {tried && missing.length > 0 && (
            <div className={styles.formError} role="alert" tabIndex={-1} ref={errRef}>
              <p>{valuation.missing}</p>
              <ul>
                {missing.map((m) => (
                  <li key={m.id}>
                    <a href={`#${m.id}`}>{m.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {failure && (
            <div className={styles.formError} role="alert" tabIndex={-1} ref={errRef}>
              <p>{valuation.errors[failure]}</p>
              <a href={getWhatsappUrl(fallbackWhatsappMessage(input))} target="_blank" rel="noopener noreferrer">
                {valuation.fallback}
              </a>
            </div>
          )}
          <button type="button" className={styles.btn} onClick={onSend} disabled={sending}>
            {sending ? valuation.sending : failure ? valuation.retry : valuation.cta}
          </button>
          <small className={styles.fine}>{valuation.fine}</small>
          <p className={styles.direct}>
            ¿Prefieres llamar o escribir un correo? <a href={`tel:${contactPhone.replace(/\s/g, "")}`}>{contactPhone}</a> ·{" "}
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </p>
        </div>
        )}
      </form>
    </section>
  );
}
