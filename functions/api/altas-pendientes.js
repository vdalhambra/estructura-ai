/**
 * /api/altas-pendientes — lectura de altas confirmadas por el agente (Pages Function).
 *
 * Contrato:
 *   GET   Header: Authorization: Bearer <ALTAS_TOKEN>
 *   - Token correcto -> 200 {altas:[{id,email,nombre,rol,plan}]} con estado='confirmada'.
 *   - Sin token / token distinto -> 401.
 *   - Comparación en tiempo constante (ver _shared.igualConstante).
 *
 * SIN CORS: lo llama el agente server-side, no el navegador. Exige Bearer.
 */

import { json, bearerAutorizado, d1Disponible, d1All } from '../_shared.js';

export async function onRequestGet(context) {
  const { request, env } = context;

  if (!bearerAutorizado(request, env)) {
    return json({ ok: false, error: 'no_autorizado' }, { status: 401 });
  }

  if (!d1Disponible(env)) {
    // Sin DB no hay altas; respondemos lista vacía para no romper al agente.
    return json({ altas: [] });
  }

  try {
    const filas = await d1All(
      env,
      `SELECT id, email, nombre, rol, plan
         FROM altas
        WHERE estado = 'confirmada'
        ORDER BY confirmada_ts ASC`,
    );
    const altas = filas.map((r) => ({
      id: r.id,
      email: r.email,
      nombre: r.nombre || '',
      rol: r.rol || '',
      plan: r.plan,
    }));
    return json({ altas });
  } catch (e) {
    console.error('[api/altas-pendientes]', e);
    return json({ ok: false, error: 'error_interno' }, { status: 500 });
  }
}
