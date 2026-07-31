/**
 * _shared.js — helpers comunes para las Cloudflare Pages Functions de Opicus.
 *
 * Todo aquí usa APIs nativas del runtime de Cloudflare Workers/Pages:
 *   - fetch (Gmail OAuth + envío)
 *   - Web Crypto (crypto.randomUUID, crypto.getRandomValues)
 *   - btoa / TextEncoder para base64url
 *   - binding D1 en context.env.DB
 * Sin dependencias externas (regla del proyecto).
 *
 * Reutiliza la lógica de envío Gmail OAuth del antiguo 07_web/api/subscribe.js
 * (Vercel): accessToken vía refresh_token, MIME text/plain, b64url. Adaptado
 * a la firma de Pages Functions (context.env en vez de process.env).
 */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------------------------------------------------------------------------
// Respuestas HTTP
// ---------------------------------------------------------------------------

// CORS permisivo. Solo se aplica a los endpoints PÚBLICOS (subscribe, confirmar).
// altas-pendientes y altas-ack NO usan CORS: los llama el agente server-side.
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

/** Respuesta JSON. `cors` añade las cabeceras CORS permisivas. */
export function json(data, { status = 200, cors = false, headers = {} } = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(cors ? CORS_HEADERS : {}),
      ...headers,
    },
  });
}

/** Respuesta HTML (para la página de confirmación de doble opt-in). */
export function html(body, { status = 200 } = {}) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

/** Preflight CORS para endpoints públicos. */
export function preflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// ---------------------------------------------------------------------------
// base64url
// ---------------------------------------------------------------------------

/**
 * Codifica una cadena UTF-8 a base64url (sin Buffer; Workers no lo expone).
 * Usa TextEncoder + btoa sobre el binario byte a byte.
 */
export function b64url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// ---------------------------------------------------------------------------
// Identificadores y tokens
// ---------------------------------------------------------------------------

/** uuid v4 nativo del runtime. */
export function uuid() {
  return crypto.randomUUID();
}

/** Token aleatorio url-safe para el enlace de doble opt-in (32 bytes). */
export function tokenAleatorio() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Comparación en tiempo constante de dos cadenas (para el Bearer ALTAS_TOKEN).
 * No corta antes de tiempo según el contenido; longitudes distintas → false
 * pero recorriendo igualmente para no filtrar la longitud por timing.
 */
export function igualConstante(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  const len = Math.max(sa.length, sb.length);
  let diff = sa.length ^ sb.length;
  for (let i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/**
 * Extrae y valida el Bearer del header Authorization contra ALTAS_TOKEN.
 * Devuelve true solo si hay token configurado y coincide en tiempo constante.
 */
export function bearerAutorizado(request, env) {
  const esperado = env.ALTAS_TOKEN;
  if (!esperado) return false; // sin secreto configurado, nadie pasa
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/);
  if (!m) return false;
  return igualConstante(m[1].trim(), esperado);
}

// ---------------------------------------------------------------------------
// Rate-limit best-effort en memoria (por instancia/isolate, efímero).
// Igual filosofía que el subscribe.js de Vercel: frena ráfagas triviales.
// Para un límite duro real haría falta Durable Objects o KV.
// ---------------------------------------------------------------------------

const PER_MIN = 5;
const PER_DAY = 30;
const _hits = new Map();

export function rateLimited(ip) {
  const now = Date.now();
  const e = _hits.get(ip) || { min: [], day: [] };
  e.min = e.min.filter((t) => t > now - 60_000);
  e.day = e.day.filter((t) => t > now - 86_400_000);
  if (e.min.length >= PER_MIN || e.day.length >= PER_DAY) {
    _hits.set(ip, e);
    return true;
  }
  e.min.push(now);
  e.day.push(now);
  _hits.set(ip, e);
  return false;
}

/** IP del cliente desde las cabeceras de Cloudflare. */
export function clientIp(request) {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For') ||
    'unknown'
  )
    .toString()
    .split(',')[0]
    .trim();
}

// ---------------------------------------------------------------------------
// Gmail OAuth (refresh_token → access_token) + envío
// ---------------------------------------------------------------------------

/** Dirección pública del agente (remitente). Override en runtime con
 * GMAIL_INBOX (Cloudflare → Settings → Variables). Se sanea de BOM /
 * caracteres de ancho cero / espacios que algún secret pudo arrastrar al
 * pegarse (un correo nunca lleva espacios). */
export function inbox(env) {
  return (env.GMAIL_INBOX || 'consultas@opicus.es').replace(/[﻿​\s]/g, '');
}

/** ¿Hay credenciales Gmail mínimas configuradas? */
export function gmailConfigurado(env) {
  return Boolean(env.GMAIL_CLIENT_ID && env.GMAIL_REFRESH_TOKEN && env.GMAIL_CLIENT_SECRET);
}

/** Canjea el refresh_token por un access_token de Gmail. */
export async function gmailAccessToken(env) {
  const body = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID,
    client_secret: env.GMAIL_CLIENT_SECRET,
    refresh_token: env.GMAIL_REFRESH_TOKEN,
    grant_type: 'refresh_token',
  });
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const j = await r.json();
  return j.access_token;
}

/**
 * Envía un correo vía Gmail API. Acepta cuerpo en texto plano y/o HTML.
 * Si `htmlBody` viene, manda multipart/alternative (texto + HTML).
 */
export async function enviarEmail(env, { to, asunto, texto, htmlBody }) {
  const token = await gmailAccessToken(env);
  const from = inbox(env);
  const asuntoMime = `=?UTF-8?B?${b64url(asunto)}?=`;

  let mime;
  if (htmlBody) {
    const boundary = `opicus_${uuid()}`;
    mime =
      `To: ${to}\r\nFrom: Opicus <${from}>\r\n` +
      `Subject: ${asuntoMime}\r\n` +
      `MIME-Version: 1.0\r\n` +
      `Content-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: text/plain; charset="UTF-8"\r\n` +
      `Content-Transfer-Encoding: 8bit\r\n\r\n${texto}\r\n\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: text/html; charset="UTF-8"\r\n` +
      `Content-Transfer-Encoding: 8bit\r\n\r\n${htmlBody}\r\n\r\n` +
      `--${boundary}--`;
  } else {
    mime =
      `To: ${to}\r\nFrom: Opicus <${from}>\r\n` +
      `Subject: ${asuntoMime}\r\n` +
      `MIME-Version: 1.0\r\n` +
      `Content-Type: text/plain; charset="UTF-8"\r\n\r\n${texto}`;
  }

  const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: b64url(mime) }),
  });
  if (!r.ok) throw new Error(`gmail send ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

// ---------------------------------------------------------------------------
// Helpers D1 (binding context.env.DB)
// ---------------------------------------------------------------------------

/** ¿Está el binding D1 disponible? */
export function d1Disponible(env) {
  return Boolean(env.DB && typeof env.DB.prepare === 'function');
}

/** Primera fila o null. */
export async function d1First(env, sql, params = []) {
  return env.DB.prepare(sql).bind(...params).first();
}

/** Ejecuta una sentencia y devuelve el `meta` (changes, etc.). */
export async function d1Run(env, sql, params = []) {
  const r = await env.DB.prepare(sql).bind(...params).run();
  return r.meta || {};
}

/** Devuelve todas las filas (`.results`). */
export async function d1All(env, sql, params = []) {
  const r = await env.DB.prepare(sql).bind(...params).all();
  return r.results || [];
}

// ---------------------------------------------------------------------------
// Purga oportunista de datos (minimización RGPD)
// ---------------------------------------------------------------------------

const PURGA_CONSUMIDA_MS = 90 * 86_400_000; // 90 días
const PURGA_PENDIENTE_MS = 30 * 86_400_000; // 30 días

/**
 * Borra altas caducadas: 'consumida' con más de 90 días y
 * 'pendiente_confirmacion' con más de 30 días (el usuario nunca llegó a
 * confirmar el alta). Se invoca de forma oportunista desde los endpoints
 * autenticados que el agente ya llama cada 20 min (/api/altas-pendientes y
 * /api/altas-ack), sin necesidad de cron adicional.
 *
 * Best-effort: cualquier fallo se registra y NO rompe al endpoint llamador.
 */
export async function purgarAltasCaducadas(env) {
  if (!d1Disponible(env)) return;
  const ahora = Date.now();
  try {
    await env.DB.prepare(
      `DELETE FROM altas
        WHERE estado = 'consumida'
          AND COALESCE(consumida_ts, creada_ts, 0) < ?
          AND COALESCE(consumida_ts, creada_ts, 0) > 0`,
    )
      .bind(ahora - PURGA_CONSUMIDA_MS)
      .run();
    await env.DB.prepare(
      `DELETE FROM altas
        WHERE estado = 'pendiente_confirmacion'
          AND COALESCE(creada_ts, 0) < ?
          AND COALESCE(creada_ts, 0) > 0`,
    )
      .bind(ahora - PURGA_PENDIENTE_MS)
      .run();
  } catch (e) {
    console.error('[purgarAltasCaducadas]', e);
  }
}

// ---------------------------------------------------------------------------
// URL base pública (para construir enlaces de confirmación)
// ---------------------------------------------------------------------------

export function baseUrl(env) {
  // Sanea BOM / ancho cero / espacios que un secret pudo arrastrar al pegarse:
  // un BOM al inicio rompe el esquema de la URL y hace que el boton del correo
  // (href) no navegue, aunque el enlace pegado a mano si funcione.
  return (env.PUBLIC_BASE_URL || 'https://opicus.es')
    .replace(/^[﻿​\s]+/, '')
    .trim()
    .replace(/\/+$/, '');
}
