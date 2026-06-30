/**
 * /api/health — sonda de salud del backend de Opicus (Cloudflare Pages Function).
 *
 * La llama el monitor del agente (06_scripts/healthcheck_web.py), NO el
 * navegador. Exige Bearer ALTAS_TOKEN (mismo secreto que altas-pendientes).
 *
 * Verifica, SIN enviar ningún correo:
 *   - D1 accesible (SELECT trivial).
 *   - El token Gmail guardado como SECRETO EN CLOUDFLARE se puede canjear por
 *     un access_token. Este es el PUNTO CIEGO histórico: el token local del
 *     agente puede estar perfectamente vivo mientras este (copia separada en
 *     los secretos de Pages) está revocado/desincronizado → /api/subscribe
 *     cae a email_fallback en silencio y el usuario no recibe el alta. El
 *     healthcheck local (healthcheck_gmail.py) NO veía este caso.
 *
 * Respuesta:
 *   200 {ok:true,  checks:{...}, inbox, errores:[]}   si TODO pasa.
 *   503 {ok:false, checks:{...}, inbox, errores:[...]} si algo falla.
 *   401                                                si falta/!coincide el Bearer.
 */

import {
  json,
  bearerAutorizado,
  d1Disponible,
  gmailConfigurado,
  gmailAccessToken,
  inbox,
} from '../_shared.js';

export async function onRequestGet(context) {
  const { request, env } = context;

  if (!bearerAutorizado(request, env)) {
    return json({ ok: false, error: 'no_autorizado' }, { status: 401 });
  }

  const checks = { d1: false, gmail_config: false, gmail_token: false };
  const errores = [];

  // --- D1 -------------------------------------------------------------------
  if (d1Disponible(env)) {
    try {
      await env.DB.prepare('SELECT 1 AS x').first();
      checks.d1 = true;
    } catch (e) {
      errores.push('d1: ' + (e && e.message ? e.message : String(e)));
    }
  } else {
    errores.push('d1: binding no disponible');
  }

  // --- Token Gmail de Cloudflare (canje refresh -> access, SIN enviar) -------
  checks.gmail_config = gmailConfigurado(env);
  if (!checks.gmail_config) {
    errores.push('gmail: faltan secretos (CLIENT_ID / CLIENT_SECRET / REFRESH_TOKEN)');
  } else {
    try {
      const tok = await gmailAccessToken(env);
      checks.gmail_token = Boolean(tok);
      if (!tok) errores.push('gmail_token: access_token vacío');
    } catch (e) {
      errores.push('gmail_token: ' + (e && e.message ? e.message : String(e)));
    }
  }

  const ok = checks.d1 && checks.gmail_config && checks.gmail_token;
  return json(
    { ok, checks, inbox: inbox(env), errores, ts: new Date().toISOString() },
    { status: ok ? 200 : 503 },
  );
}
