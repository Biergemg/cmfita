import { contactEmail, contactPhone, getWhatsappUrl } from "@/lib/site";

// Texto de la landing de Imperpre para empresas e instituciones (B2B). Alcance: solo losa de concreto y solo membrana
// prefabricada termofusionada. Sin casa habitación ni lámina. Recorrido: reconocer la situación, ver la oferta, ver obras
// y garantías, solicitar la revisión; después, para quien quiera más detalle, cómo entra el agua y cómo se corrige.
// No se publican plazos de garantía de mano de obra, clientes ni metros ejecutados mientras no estén confirmados por FITA.

export const CTA = "Solicitar revisión técnica";
export const CTA_SHORT = "Solicitar revisión";

export const nav = [
  { href: "#revision", label: "La revisión" },
  { href: "#sistemas", label: "Sistemas y garantía" },
  { href: "#metodo", label: "Cómo se corrige" },
  { href: "#preguntas", label: "Preguntas" },
];

export const hero = {
  kicker: "Para empresas e instituciones en Tampico, Ciudad Madero y Altamira",
  title: "Antes de cotizar la azotea, encuentra por dónde entra el agua.",
  body: "Revisamos sin costo la losa de concreto de tu nave, bodega, oficina o edificio y te entregamos una Ficha de Hallazgos con fotos por zona: qué se encontró, qué requiere atención y qué conviene hacer.",
  primary: CTA,
  secondary: "Ver qué incluye",
  note: "La ficha se queda en tu empresa, contrates o no.",
  hint: "Membrana prefabricada termofusionada",
  before: "Losa en preparación · obra de Imperpre",
  after: "Membrana prefabricada instalada · obra de Imperpre",
};

export const recognition = {
  title: "Cuando llueve, la operación se acomoda a la gotera",
  intro: "En naves, oficinas y edificios, la temporada de lluvias suele reconocerse por escenas como estas:",
  items: [
    "Cubetas y plásticos en el mismo punto, cada temporada.",
    "Mercancía, archivo o equipo movido «mientras tanto».",
    "Áreas que no se usan los días de lluvia.",
    "Plafones manchados o caídos en oficinas y pasillos.",
    "Pisos mojados donde camina el personal o los clientes.",
    "La misma reparación, pagada otra vez al año siguiente.",
  ],
  closing:
    "Si alguna te suena, no es descuido. La gotera se atiende donde aparece, y no siempre aparece donde entra el agua.",
};

export const discovery = {
  title: "El agua no siempre cae donde entra",
  paragraphs: [
    "Sobre una losa, el agua viaja. Entra por una grieta, por una unión abierta junto al pretil o por una zona donde se encharca. Avanza por la losa o entre capas viejas de impermeabilizante y gotea donde encuentra salida, que puede estar lejos del punto de entrada.",
    "Por eso un parche encima de la mancha puede aguantar una temporada y fallar la siguiente: tapó el lugar equivocado. Antes de decidir qué aplicar, hay que saber por dónde entra el agua, y eso se ve en sitio, arriba y abajo de la losa.",
  ],
  listTitle: "Dónde suele empezar una filtración",
  list: [
    "Grietas y juntas de la losa",
    "Uniones con pretiles y chaflanes",
    "Zonas donde el agua se queda encharcada",
    "Bajantes tapadas o insuficientes",
    "Impermeabilizante anterior despegado o agotado",
    "Bases de equipos, domos y tuberías",
  ],
  photo: "/imperpre/obra-proceso-equipo.jpg",
  photoAlt: "Personal de Imperpre preparando una losa de concreto deteriorada antes de impermeabilizar",
  caption: "Losa deteriorada en preparación · obra de Imperpre",
};

export const consequences = {
  title: "Una filtración rara vez se queda en la azotea",
  intro: "No todos los inmuebles viven todo esto. Pero cuando el agua entra una y otra vez, el costo aparece en varios frentes:",
  items: [
    { title: "Operación", body: "Áreas detenidas o reacomodadas los días de lluvia y tiempo del equipo dedicado a resolver lo urgente." },
    { title: "Inventario y equipo", body: "Mercancía, archivo, servidores o maquinaria a pocos centímetros del goteo." },
    { title: "Instalaciones", body: "Agua cerca de lámparas, contactos, tableros o equipos de clima." },
    { title: "Acabados", body: "Plafones manchados o caídos, pintura que se ampolla y aplanados que se desprenden." },
    { title: "Seguridad", body: "Pisos mojados en zonas de paso del personal, proveedores o clientes." },
    { title: "Presupuesto", body: "Reparaciones que se repiten cada temporada porque el origen sigue ahí." },
  ],
};

export const urgent = {
  title: "Cuándo no hay que esperar una revisión",
  items: [
    {
      title: "Agua cerca de lámparas, contactos o tableros",
      body: "Corta la energía de esa zona sin tocar nada mojado y pide la revisión de un electricista.",
    },
    {
      title: "Varilla expuesta, grietas que crecen o piezas que se desprenden",
      body: "Aparta al personal de esa área y solicita una evaluación estructural.",
    },
  ],
  foot: "La impermeabilización protege la losa del agua; no sustituye una evaluación estructural. Si durante la revisión vemos señales de ese tipo, las anotamos aparte en la ficha para que las atienda el especialista adecuado.",
};

export const decide = {
  title: "Primero conocer la azotea. Después elegir el tratamiento.",
  body: "Un precio por metro cuadrado sin revisar responde a «¿cuánto cuesta cubrir?», no a «¿por qué entra el agua?». Antes de aprobar el gasto, quien decide necesita saber qué está fallando, dónde y qué puede programarse.",
  season:
    "Y conviene saberlo con tiempo: una azotea mojada no se impermeabiliza bien, así que estas decisiones se toman mejor en meses secos, antes de la temporada de lluvias.",
  without: {
    title: "Decidir sin revisar",
    items: [
      "Se cubre la superficie y la causa puede quedar debajo.",
      "Las propuestas se comparan solo por precio por metro.",
      "Se aprueba sin saber qué es urgente y qué puede esperar.",
    ],
  },
  with: {
    title: "Decidir con la Ficha de Hallazgos",
    items: [
      "Cada hallazgo queda ubicado por zona y fotografiado.",
      "Se distingue lo que requiere atención de lo que puede programarse.",
      "Lo que no es impermeabilización queda señalado aparte.",
    ],
  },
};

export const offer = {
  title: "Revisión técnica de azotea, sin costo",
  lead: "Un técnico recorre la azotea y, cuando hace falta, las áreas donde aparece el agua. Después recibes la Ficha de Hallazgos de tu azotea.",
  reviewTitle: "Qué se revisa",
  review: [
    "Losa de concreto",
    "Grietas y juntas",
    "Pretiles y chaflanes",
    "Pendientes y zonas de encharcamiento",
    "Bajantes y coladeras",
    "Impermeabilización existente",
    "Bases de equipos, domos y tuberías",
    "Señales de filtración en interiores, cuando corresponde",
  ],
  reviewNote: "Se revisan las condiciones visibles y las zonas accesibles de forma segura.",
  card: {
    title: "Ficha de Hallazgos de la Azotea",
    sub: "Documento digital con fotografías y referencias por zona",
    rows: [
      { n: "1", title: "Lo que se observó", body: "Condiciones visibles, con fotografía y ubicación en la azotea." },
      { n: "2", title: "Lo que requiere atención", body: "Y lo que puede programarse, con el fundamento técnico de cada caso." },
      { n: "3", title: "Lo que necesita otro especialista", body: "Señales de estructura, electricidad u otras instalaciones, anotadas aparte." },
      { n: "4", title: "Trabajos a considerar", body: "La base para la propuesta, explicada sin tecnicismos." },
    ],
    foot: "La ficha distingue lo que se observó de sus posibles causas. Es una revisión visual: no es un dictamen estructural ni garantiza detectar todas las filtraciones.",
  },
  proposalTitle: "Propuesta técnica escrita, cuando procede",
  proposal: [
    "Alcance recomendado y zonas de intervención",
    "Trabajos previos a impermeabilizar",
    "Nivel de membrana y espesor",
    "Etapas técnicamente viables",
    "Condiciones de ejecución y de garantía",
    "Presupuesto específico, con factura",
  ],
  promises: [
    { title: "La ficha es de tu empresa", body: "Se queda contigo, contrates o no." },
    { title: "Sin obligación de contratar", body: "Decides con la información en la mano." },
    { title: "Nada fuera de lo aprobado", body: "Ningún trabajo adicional se ejecuta sin tu autorización." },
  ],
  cta: CTA,
  eligibility:
    "Para empresas e instituciones con azotea de losa de concreto en Tampico, Ciudad Madero y Altamira. No atendemos casa habitación ni techos de lámina. Sujeta a cobertura y agenda.",
};

// Tres niveles de membrana. Las garantías de material son las que publica cada fabricante para su producto y espesor;
// no se presentan como garantía de FITA ni se publican años aquí. El plazo de mano de obra lo define FITA en el contrato.
export const systems = {
  title: "Tres niveles de membrana. Una sola forma de instalar.",
  intro:
    "Solo instalamos membrana prefabricada termofusionada sobre losa de concreto. El nivel se elige con los hallazgos, el uso de la azotea y el presupuesto; la preparación de la losa es la misma en los tres.",
  tiers: [
    { title: "Económico · Impac", body: "Membranas APP o SBS de Impac para presupuestos ajustados. La marca y el espesor quedan en la propuesta." },
    { title: "Estándar · Protexa", body: "Membranas prefabricadas de Protexa. El fabricante publica la garantía de cada línea y espesor." },
    { title: "Premium · Sika", body: "Membranas SikaShield de Sika, para azoteas donde conviene el material de gama más alta." },
  ],
  warrantyTitle: "Cómo funciona la garantía",
  warranty: [
    {
      title: "Garantía del material",
      body: "La que publica el fabricante para el producto y el espesor instalados. Te entregamos su ficha técnica. No la presentamos como garantía nuestra.",
    },
    {
      title: "Garantía de mano de obra FITA",
      body: "Por escrito, sobre las zonas intervenidas. Su plazo y sus condiciones quedan en el contrato.",
    },
    {
      title: "Mantenimiento anual",
      body: "El primer año va incluido. Después, una visita anual: limpieza de coladeras y bajantes, revisión de traslapes, remates y encharcamientos, con reporte fotográfico. La garantía de mano de obra sigue vigente mientras el mantenimiento esté al día.",
    },
  ],
};

export const method = {
  title: "Si decides corregir, la membrana es la última capa",
  intro: "El trabajo sigue el orden que marcan los hallazgos de tu azotea.",
  steps: [
    {
      n: "1",
      title: "Corrección",
      body: "Primero se atienden los puntos críticos incluidos en el alcance: grietas, juntas, chaflanes, remates y material deteriorado.",
      img: "/imperpre/obra-proceso-equipo.jpg",
      alt: "Personal de Imperpre resanando una losa de concreto antes de impermeabilizar",
    },
    {
      n: "2",
      title: "Manejo del agua",
      body: "Después se revisan pendientes, bajantes y lo necesario para que el agua de lluvia salga de la losa.",
      img: "/imperpre/obra-resultado-panoramica-hero.jpg",
      alt: "Azotea con membrana prefabricada instalada y coladera pluvial",
    },
    {
      n: "3",
      title: "Cobertura",
      body: "Al final se instala membrana prefabricada termofusionada sobre la superficie ya preparada.",
      img: "/imperpre/obra-instalacion-altura.jpg",
      alt: "Técnico de Imperpre termofusionando membrana prefabricada sobre un pretil",
    },
  ],
  afterTitle: "Durante y después de la obra",
  after: [
    { title: "Coordinación con tu operación", body: "Horarios, accesos, permisos de trabajo y condiciones de seguridad se definen con tu equipo antes de iniciar." },
    { title: "Control de alcance", body: "Nada fuera del presupuesto aprobado se ejecuta sin autorización." },
    { title: "Entrega documentada", body: "Relación de zonas intervenidas, fotografías del trabajo realizado y recomendaciones de mantenimiento." },
    {
      title: "Garantía por escrito",
      body: "Material con la garantía del fabricante; mano de obra con garantía de FITA ligada al mantenimiento anual. Plazos y condiciones en el contrato.",
    },
  ],
  closing:
    "Trabajamos solo azoteas de losa de concreto, con membrana prefabricada termofusionada. No atendemos casa habitación, techos de lámina ni reparaciones estructurales.",
};

export const works = {
  title: "Membrana prefabricada en obras de Imperpre",
  intro: "Fotografías reales de preparación, instalación y terminado.",
  photos: [
    { src: "/imperpre/obra-resultado-atardecer.jpg", alt: "Azotea con membrana prefabricada instalada hasta los pretiles", tag: "Terminado" },
    { src: "/imperpre/obra-progreso-skyline.jpg", alt: "Membrana prefabricada en instalación con rollos y tanque de gas sobre la azotea", tag: "En instalación" },
    { src: "/imperpre/obra-instalacion-altura.jpg", alt: "Instalación de membrana prefabricada en pretil a altura", tag: "Remates" },
    { src: "/imperpre/obra-materiales-montacargas.jpg", alt: "Rollos de membrana prefabricada cargados para la obra", tag: "Material en obra" },
  ],
  operatedBy: {
    title: "Quién responde por el servicio",
    body: "Imperpre es el servicio de impermeabilización de Construcción y Mantenimientos FITA, S.A. de C.V., empresa de construcción de infraestructura industrial e institucional. Propuestas, contratos y facturas se emiten a su nombre.",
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
  fine: "Sin costo y sin compromiso. Sujeta a cobertura y agenda.",
};

export type ValuationInput = {
  company: string;
  who: string;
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
