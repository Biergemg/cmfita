import { contactEmail, contactPhone, getWhatsappUrl } from "@/lib/site";

// Texto de la landing de Imperpre para empresas e instituciones (B2B). Alcance: solo losa de concreto y solo membrana
// prefabricada termofusionada. Sin casa habitación ni lámina. La página vende solo la revisión técnica (el diagnóstico).
// Recorrido: reconocer la situación, entender por qué el agua no gotea donde entra, la oferta, obras, solicitar la revisión;
// después, cómo se corrige y preguntas frecuentes (niveles de membrana y garantía van ahí).
// No se publican marcas, clientes ni metros ejecutados.

export const CTA = "Pedir mi revisión sin costo";
export const CTA_SHORT = "Pedir revisión";

export const nav = [
  { href: "#revision", label: "La revisión" },
  { href: "#obras", label: "Obras" },
  { href: "#metodo", label: "Cómo se corrige" },
  { href: "#preguntas", label: "Preguntas" },
];

export const hero = {
  kicker: "Para empresas e instituciones en Tampico, Ciudad Madero y Altamira",
  title: "Deja de pagar la misma reparación cada temporada: primero encontramos por dónde entra el agua.",
  body: "Revisamos sin costo la losa de concreto de tu nave, bodega, oficina o edificio y te entregamos una Ficha de Hallazgos con fotos por zona: por dónde entra el agua, qué requiere atención y qué conviene hacer.",
  primary: CTA,
  secondary: "Ver qué incluye",
  note: "La ficha se queda en tu empresa, contrates o no.",
  hint: "Membrana prefabricada termofusionada",
  before: "Losa en preparación · obra de Imperpre",
  after: "Membrana prefabricada instalada · obra de Imperpre",
};

export const recognition = {
  title: "Cuando llueve, la operación se acomoda a la gotera",
  intro: "En naves, oficinas y edificios, la temporada de lluvias se reconoce así:",
  items: [
    "Cubetas y plásticos en el mismo punto, cada temporada.",
    "Mercancía, archivo o equipo movido «mientras tanto».",
    "Áreas que no se usan los días de lluvia y pisos mojados donde camina el personal.",
    "Plafones manchados o caídos en oficinas y pasillos.",
    "La misma reparación, pagada otra vez al año siguiente.",
  ],
  closing: "No es descuido. La gotera se atiende donde aparece, y no siempre aparece donde entra el agua.",
};

export const discovery = {
  title: "El agua no gotea donde entra",
  paragraphs: [
    "Sobre una losa, el agua viaja. Entra por una grieta, por una unión junto al pretil o por una zona donde se encharca. Luego avanza entre capas viejas de impermeabilizante y gotea lejos de donde entró. Por eso un parche encima de la mancha aguanta una temporada y falla la siguiente: tapó el lugar equivocado.",
    "Un precio por metro cuadrado responde a «¿cuánto cuesta cubrir?», no a «¿por qué entra el agua?». Antes de aprobar el gasto, conviene saber qué está fallando y dónde.",
  ],
  listTitle: "Dónde suele empezar una filtración",
  list: [
    "Grietas y juntas de la losa",
    "Uniones con pretiles y chaflanes",
    "Zonas donde el agua se encharca",
    "Bajantes tapadas o insuficientes",
    "Impermeabilizante viejo despegado",
    "Bases de equipos, domos y tuberías",
  ],
  photo: "/imperpre/obra-proceso-equipo.jpg",
  photoAlt: "Personal de Imperpre preparando una losa de concreto deteriorada antes de impermeabilizar",
  caption: "Losa deteriorada en preparación · obra de Imperpre",
};

// La oferta vende solo la revisión.
export const offer = {
  title: "Revisión técnica de azotea, sin costo",
  lead: "Personal técnico de nuestro equipo, no un vendedor, recorre la azotea y, cuando hace falta, las áreas donde aparece el agua. La visita dura de 40 minutos a una hora. En menos de 48 horas recibes la Ficha de Hallazgos de tu azotea.",
  card: {
    title: "Ficha de Hallazgos de la Azotea",
    sub: "Documento digital con fotografías y referencias por zona",
    rows: [
      { n: "1", title: "Lo que se observó", body: "Con fotografía y ubicación en la azotea." },
      { n: "2", title: "Lo que requiere atención", body: "Y lo que puede programarse." },
      { n: "3", title: "Lo que necesita otro especialista", body: "Estructura o electricidad, anotado aparte." },
      { n: "4", title: "Trabajos a considerar", body: "Explicados sin tecnicismos." },
    ],
    foot: "Es una revisión visual de las zonas accesibles. No es un dictamen estructural.",
  },
  value: "Puedes usar la ficha para comparar cualquier propuesta, la nuestra o la de otra empresa.",
  next: "Si decides corregir, recibes una propuesta escrita con alcance, etapas y presupuesto, y nada se hace sin tu autorización. El trabajo lleva factura y 3 años de garantía por escrito en mano de obra, con una visita gratis de mantenimiento preventivo el primer año. Los términos completos van en cada presupuesto personalizado.",
  season: "Una azotea mojada no se impermeabiliza bien, por eso conviene revisarla en meses secos, antes de la temporada de lluvias.",
  cta: CTA,
  eligibility:
    "Para empresas e instituciones con azotea de losa de concreto en Tampico, Ciudad Madero y Altamira. No atendemos casa habitación ni techos de lámina.",
};

export const method = {
  title: "Si decides corregir, la membrana es la última capa",
  intro: "El trabajo sigue el orden que marcan los hallazgos de tu azotea.",
  steps: [
    {
      n: "1",
      title: "Corrección",
      body: "Grietas, juntas, chaflanes, remates y material deteriorado.",
      img: "/imperpre/obra-proceso-equipo.jpg",
      alt: "Personal de Imperpre resanando una losa de concreto antes de impermeabilizar",
    },
    {
      n: "2",
      title: "Manejo del agua",
      body: "Pendientes y bajantes para que el agua salga de la losa.",
      img: "/imperpre/obra-resultado-panoramica-hero.jpg",
      alt: "Azotea con membrana prefabricada instalada y coladera pluvial",
    },
    {
      n: "3",
      title: "Cobertura",
      body: "Membrana prefabricada termofusionada sobre la superficie ya preparada.",
      img: "/imperpre/obra-instalacion-altura.jpg",
      alt: "Técnico de Imperpre termofusionando membrana prefabricada sobre un pretil",
    },
  ],
  afterTitle: "Al terminar",
  after: [
    { title: "Entrega documentada", body: "Relación de zonas intervenidas, con fotos y recomendaciones de mantenimiento." },
  ],
  closing: "",
};

// Prueba: fotos originales de varios proyectos. Sin nombres de clientes, por decisión de FITA.
export const works = {
  title: "Obras de Imperpre",
  intro: "Fotos originales de varios proyectos. Por respeto a nuestros clientes, no publicamos sus nombres.",
  photos: [
    { src: "/imperpre/obra-resultado-atardecer.jpg", alt: "Azotea con membrana prefabricada instalada hasta los pretiles", tag: "Terminado: membrana hasta los pretiles" },
    { src: "/imperpre/obra-progreso-skyline.jpg", alt: "Membrana prefabricada en instalación con rollos y tanque de gas sobre la azotea", tag: "En instalación: piso y pretiles" },
    { src: "/imperpre/obra-instalacion-altura.jpg", alt: "Instalación de membrana prefabricada en pretil a altura", tag: "Remates: la membrana sube por el pretil, donde suelen empezar las filtraciones" },
    { src: "/imperpre/obra-resultado-panoramica-hero.jpg", alt: "Azotea con membrana prefabricada instalada y coladera libre", tag: "Coladera libre para que el agua salga" },
  ],
  operatedBy: {
    title: "Quién responde por el servicio",
    body: "Imperpre es el servicio de impermeabilización de Construcción y Mantenimientos FITA, S.A. de C.V. Propuestas, contratos y facturas se emiten a su nombre.",
    rows: [
      ["Razón social", "Construcción y Mantenimientos FITA, S.A. de C.V."],
      ["RFC", "CMF140509C49"],
      ["Domicilio", "Paseo de los Mexicas 126-D, col. 16 de Septiembre, Ciudad Madero, Tamps."],
      ["Teléfono", contactPhone],
      ["Correo", contactEmail],
    ] as const,
  },
};

export const faqTitle = "Antes de solicitar la revisión";

// Calificación: empresa, quién escribe, tipo de inmueble, municipio, losa de concreto, superficie y urgencia.
// La superficie se pregunta en rangos desde 100 m²; casa habitación y lámina reciben una nota de fuera de alcance.
export const valuation = {
  title: "Solicita la revisión técnica de tu azotea",
  intro: "Responde con unos toques y armamos el mensaje de WhatsApp por ti. Tú decides si lo envías.",
  propertyTypes: ["Nave industrial o bodega", "Oficinas o comercio", "Hotel, hospital o colegio", "Edificio o condominio", "Casa habitación"],
  municipalities: ["Tampico", "Ciudad Madero", "Altamira", "Otro municipio"],
  roofs: ["Losa de concreto", "Lámina", "No estoy seguro"],
  sizes: ["100 a 300 m²", "300 a 1,000 m²", "Más de 1,000 m²", "No lo sé"],
  active: ["Sí, hay goteras ahora", "En las últimas lluvias", "No por ahora"],
  outOfScope:
    "Este servicio atiende empresas e instituciones con azotea de losa de concreto en Tampico, Ciudad Madero y Altamira. No atendemos casa habitación ni techos de lámina. Si tu caso es distinto, puedes enviar el mensaje y te diremos si podemos ayudarte.",
  missing: "Para enviar el mensaje falta responder:",
  incentiveTitle: "Lo que recibes",
  incentive: "Después de la visita, la Ficha de Hallazgos de tu azotea. Se queda en tu empresa, contrates o no.",
  cta: CTA,
  phoneLabel: "WhatsApp o teléfono para confirmar la visita",
  phonePlaceholder: "10 dígitos",
  fine: "Sin costo y sin compromiso, sujeta a cobertura y agenda. Revisar con la losa seca permite corregir antes de las lluvias.",
};

export type ValuationInput = {
  company: string;
  who: string;
  phone?: string;
  propertyType?: string;
  municipality?: string;
  roof?: string;
  size?: string;
  active?: string;
};

const ACTIVE_TEXT: Record<string, string> = {
  "Sí, hay goteras ahora": "hay goteras ahora",
  "En las últimas lluvias": "hubo goteras en las últimas lluvias",
  "No por ahora": "por ahora no hay goteras",
};

export function buildValuationMessage(input: ValuationInput): string {
  const kind = input.propertyType ? ` (${input.propertyType.toLowerCase()})` : "";
  const town =
    input.municipality && input.municipality !== "Otro municipio"
      ? ` en ${input.municipality}`
      : input.municipality
        ? " fuera de Tampico, Madero y Altamira"
        : "";
  const place = `${input.company ? input.company : "una empresa"}${kind}${town}`;
  const from = input.who ? `Soy ${input.who}, de ${place}.` : `Escribo de ${place}.`;
  const lines = [`Hola, Imperpre. ${from}`, "Quiero solicitar la revisión técnica de la azotea, sin costo."];
  const facts = [
    input.roof ? `Azotea: ${input.roof.toLowerCase()}` : "",
    input.size ? `Superficie aproximada: ${input.size}` : "",
    input.active ? `Goteras: ${ACTIVE_TEXT[input.active] ?? input.active.toLowerCase()}` : "",
  ].filter(Boolean);
  if (facts.length) lines.push(`${facts.join(". ")}.`);
  lines.push("¿Qué días tienen disponibles para la visita?");
  return lines.join("\n");
}

// Respuestas necesarias para calificar la solicitud antes de agendar.
export function missingAnswers(input: ValuationInput): Array<{ id: string; label: string }> {
  const out: Array<{ id: string; label: string }> = [];
  if (!input.company.trim()) out.push({ id: "imp-company", label: "nombre de la empresa" });
  if (!input.who.trim()) out.push({ id: "imp-who", label: "tu nombre y cargo" });
  if ((input.phone ?? "").replace(/\D/g, "").length < 10) out.push({ id: "imp-phone", label: "WhatsApp o teléfono" });
  if (!input.propertyType) out.push({ id: "imp-t-0", label: "tipo de inmueble" });
  if (!input.municipality) out.push({ id: "imp-m-0", label: "municipio" });
  if (!input.roof) out.push({ id: "imp-r-0", label: "tipo de azotea" });
  if (!input.size) out.push({ id: "imp-z-0", label: "superficie aproximada" });
  if (!input.active) out.push({ id: "imp-a-0", label: "si hay goteras" });
  return out;
}

export function isOutOfScope(input: ValuationInput): boolean {
  return input.propertyType === "Casa habitación" || input.municipality === "Otro municipio" || input.roof === "Lámina";
}

export const footerWhatsappMessage = "Hola, Imperpre. Quiero solicitar la revisión técnica de la azotea de mi empresa.";

export const valuationUrl = (message: string) => getWhatsappUrl(message);
