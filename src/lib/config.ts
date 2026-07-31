/**
 * Configuración central del producto. Un único sitio para los datos
 * "de verdad" del agente de Seguridad Estructural SL, para no dispersar
 * direcciones de correo ni textos por los componentes.
 */

// Dirección pública del agente (FASE 5). Las consultas técnicas llegan aquí;
// Cloudflare Email Routing las reenvía al buzón Gmail que sondea el polling,
// que las identifica, redacta y deja borrador (saliente desde esta misma
// dirección vía alias 'Enviar como').
export const INBOX_AGENTE = 'consultas@opicus.es';

// Contacto humano de soporte al cliente (no automatizado). Dirección de marca
// info@opicus.es: Cloudflare Email Routing la reenvía al buzón de soporte de la
// empresa (info@seguridadestructural.com, en serviciodecorreo.es) que atiende el
// equipo. Distinta de consultas@ (el agente automático).
export const CONTACTO_EMPRESA = 'info@opicus.es';

export const MARCA = 'Opicus';
export const EMPRESA = 'Seguridad Estructural SL';

// Aviso legal sobre el alcance de las respuestas. Fuente única de verdad: se
// usa en la web (Hero + footer) y DEBE COINCIDIR LITERALMENTE con el pie de los
// correos y del PDF (06_scripts/branding.py → DISCLAIMER). Si se cambia aquí,
// cambiarlo allí en el mismo commit.
// Reescrito el 30-jul-2026: el texto anterior ("Respuesta asistida por un
// técnico") sugería que la escribía una persona, cuando la auditoría del 29/30-jul
// midió que el 74 % sale sin corrección de fondo. Además el art. 50.1 del
// Reglamento (UE) 2024/1689 (aplicable 2-ago-2026) obliga a que quien interactúa
// con una IA lo sepa. Ver <vault>/knowledge/legal/ai-act-cumplimiento.md
export const DISCLAIMER =
  'Esta respuesta la redacta un sistema de inteligencia artificial sobre el ' +
  'corpus normativo de Opicus y la revisa un técnico antes de enviarla. En ' +
  'ningún caso tiene validez como certificado o informe oficial. En caso de ' +
  'requerir documentación certificada contactar con info@opicus.es.';

// Claim corto de transparencia (badge del Hero). Segunda fuente única de verdad
// duplicada: DEBE COINCIDIR LITERALMENTE con 06_scripts/branding.py →
// CLAIM_TRANSPARENCIA, que es el pie de una línea del PDF. Si se cambia aquí,
// cambiarlo allí en el mismo commit.
// Añadida el 31-jul-2026: el badge tenía el texto "Respuesta asistida por un
// técnico" hardcodeado, que sobrevivió a la reescritura del 30-jul porque no
// leía ninguna constante. El orden importa igual que en DISCLAIMER: primero
// QUIÉN redacta (la IA), después quién revisa. El badge lo pinta en mayúsculas
// por CSS (uppercase); aquí va en su forma natural.
export const CLAIM_TRANSPARENCIA =
  'Redactada por IA y revisada por un técnico · sin validez oficial';

// Versión vigente de la política de privacidad aceptada en el alta. Debe
// coincidir con la versión publicada en /legal/privacidad.html; se envía en el
// POST de /api/subscribe y se persiste en D1 (columna altas.politica_version)
// como prueba de qué texto aceptó el usuario.
export const POLITICA_VERSION = '2026-07-07';

// Rutas de las páginas legales estáticas (public/legal/*.html). Se resuelven
// contra BASE_URL para funcionar tanto en raíz ('/') como bajo un prefijo
// (p. ej. '/opicus/' en el mirror de GitHub Pages).
const BASE: string = (import.meta as any).env?.BASE_URL ?? '/';
export const LEGAL_URLS = {
  avisoLegal: `${BASE}legal/aviso-legal.html`,
  privacidad: `${BASE}legal/privacidad.html`,
  condiciones: `${BASE}legal/condiciones.html`,
} as const;

// Base del backend de suscripción. En local/desarrollo y en el túnel se
// sirve desde el mismo origen (''). En un host estático (GitHub Pages)
// se puede apuntar a un backend externo vía VITE_API_BASE.
export const API_BASE: string =
  (import.meta as any).env?.VITE_API_BASE?.replace(/\/$/, '') ?? '';

// Destino del CTA de la sección de suscripción (Fase D).
// PLACEHOLDER: hoy apunta a "#" (sin pasarela). Cuando exista el
// Stripe Payment Link, sustituir por su URL. Override por entorno vía
// VITE_SUBSCRIBE_URL para no tocar código al activar el pago.
export const SUBSCRIBE_URL: string =
  (import.meta as any).env?.VITE_SUBSCRIBE_URL ?? '#';

// Normativa que cubre la base documental (real: CTE, Código Estructural,
// EHE-08, EAE, Eurocódigos).
export const NORMATIVA = [
  'CTE DB-SE-A',
  'CTE DB-SE-AE',
  'CTE DB-SE-C',
  'Código Estructural',
  'EHE-08',
  'EAE',
  'Eurocódigo 2',
  'Eurocódigo 3',
];
