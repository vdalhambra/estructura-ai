/**
 * /api/altas-ack — el agente confirma qué altas ya consumió (Pages Function).
 *
 * Contrato:
 *   POST  Header: Authorization: Bearer <ALTAS_TOKEN>   body {ids:[...]}
 *   - UPDATE estado='consumida', consumida_ts para esos ids (solo si estaban
 *     en 'confirmada'; no revive consumidas ni toca pendientes).
 *   - -> 200 {ok:true, consumidas:N}.
 *   - Sin token / token distinto -> 401. Comparación en tiempo constante.
 *
 * SIN CORS: lo llama el agente server-side. Exige Bearer.
 */

import { json, bearerAutorizado, d1Disponible, purgarAltasCaducadas } from '../_shared.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!bearerAutorizado(request, env)) {
    return json({ ok: false, error: 'no_autorizado' }, { status: 401 });
  }

  // Purga oportunista (retención de datos): endpoint autenticado que el
  // agente llama cada 20 min. Best-effort, fuera del camino de respuesta.
  context.waitUntil(purgarAltasCaducadas(env));

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const ids = Array.isArray(body?.ids)
    ? body.ids.filter((x) => typeof x === 'string' && x.length > 0)
    : [];

  if (ids.length === 0) {
    return json({ ok: true, consumidas: 0 });
  }

  if (!d1Disponible(env)) {
    return json({ ok: false, error: 'db_no_configurada' }, { status: 500 });
  }

  try {
    const ahora = Date.now();
    const placeholders = ids.map(() => '?').join(',');
    const r = await env.DB.prepare(
      `UPDATE altas
          SET estado = 'consumida', consumida_ts = ?
        WHERE estado = 'confirmada' AND id IN (${placeholders})`,
    )
      .bind(ahora, ...ids)
      .run();

    const consumidas = (r.meta && typeof r.meta.changes === 'number') ? r.meta.changes : 0;
    return json({ ok: true, consumidas });
  } catch (e) {
    console.error('[api/altas-ack]', e);
    return json({ ok: false, error: 'error_interno' }, { status: 500 });
  }
}
