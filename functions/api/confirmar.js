/**
 * /api/confirmar?token=... — segundo paso del doble opt-in (Pages Function).
 *
 * Contrato:
 *   GET ?token=...
 *   - Token válido y alta pendiente -> UPDATE estado='confirmada', confirmada_ts;
 *     devuelve página HTML amable ("Correo confirmado").
 *   - Token inválido / ya usado / inexistente -> HTML de error suave (no 500).
 *
 * CORS permisivo (endpoint público; aunque se abre desde el navegador como
 * navegación normal, mantenemos CORS por coherencia con subscribe).
 */

import { html, preflight, d1Disponible } from '../_shared.js';

export async function onRequestOptions() {
  return preflight();
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const token = (url.searchParams.get('token') || '').trim();

  if (!token || !d1Disponible(env)) {
    return html(paginaError(), { status: 400 });
  }

  try {
    const alta = await env.DB.prepare(
      `SELECT id, estado FROM altas WHERE token_confirmacion = ? LIMIT 1`,
    )
      .bind(token)
      .first();

    // Token desconocido.
    if (!alta) {
      return html(paginaError(), { status: 404 });
    }

    // Ya confirmada o ya consumida: mensaje amable, idempotente.
    if (alta.estado === 'confirmada' || alta.estado === 'consumida') {
      return html(paginaYaConfirmada());
    }

    if (alta.estado !== 'pendiente_confirmacion') {
      return html(paginaError(), { status: 409 });
    }

    await env.DB.prepare(
      `UPDATE altas
          SET estado = 'confirmada', confirmada_ts = ?
        WHERE id = ? AND estado = 'pendiente_confirmacion'`,
    )
      .bind(Date.now(), alta.id)
      .run();

    return html(paginaConfirmada());
  } catch (e) {
    console.error('[api/confirmar]', e);
    return html(paginaError(), { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// Páginas HTML (español, marca Opicus). Plantillas fijas.
// ---------------------------------------------------------------------------

function envoltura(titulo, cuerpo, { acento = '#0f172a' } = {}) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titulo} · Opicus</title>
</head>
<body style="margin:0;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2937;min-height:100vh;display:flex;align-items:center;justify-content:center;">
  <div style="max-width:480px;margin:24px;padding:36px 28px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;text-align:center;">
    <div style="font-size:22px;font-weight:700;color:${acento};margin-bottom:20px;">Opicus</div>
    ${cuerpo}
    <p style="font-size:12px;color:#9ca3af;margin:28px 0 0;">
      Consultoría técnica estructural asistida por IA
    </p>
  </div>
</body>
</html>`;
}

function paginaConfirmada() {
  return envoltura(
    'Correo confirmado',
    `<h1 style="font-size:20px;margin:0 0 12px;color:#15803d;">¡Correo confirmado!</h1>
     <p style="font-size:15px;line-height:1.6;margin:0;color:#374151;">
       Gracias por confirmar tu alta. Activaremos tu acceso en breve y te avisaremos por correo.
     </p>`,
    { acento: '#15803d' },
  );
}

function paginaYaConfirmada() {
  return envoltura(
    'Alta ya confirmada',
    `<h1 style="font-size:20px;margin:0 0 12px;color:#0f172a;">Tu alta ya estaba confirmada</h1>
     <p style="font-size:15px;line-height:1.6;margin:0;color:#374151;">
       No hace falta hacer nada más. Si aún no tienes acceso, lo activaremos en breve.
     </p>`,
  );
}

function paginaError() {
  return envoltura(
    'Enlace no válido',
    `<h1 style="font-size:20px;margin:0 0 12px;color:#b45309;">Este enlace no es válido</h1>
     <p style="font-size:15px;line-height:1.6;margin:0;color:#374151;">
       El enlace de confirmación es incorrecto, ha caducado o ya se usó.
       Si crees que es un error, solicita el alta de nuevo o escríbenos.
     </p>`,
    { acento: '#b45309' },
  );
}
