# Cloudflare Pages Functions — backend de altas de Opicus

Backend del alta de suscripción con **doble opt-in**, sobre Cloudflare Pages
Functions + base de datos **D1**. Sin dependencias externas: solo `fetch` y
Web Crypto nativos del runtime de Workers.

## Mapa de endpoints

| Ruta                      | Método | Quién llama        | Auth            | CORS |
|---------------------------|--------|--------------------|-----------------|------|
| `/api/subscribe`          | POST   | navegador (web)    | —               | sí   |
| `/api/confirmar`          | GET    | navegador (enlace) | token en query  | sí   |
| `/api/altas-pendientes`   | GET    | agente (Python)    | Bearer ALTAS_TOKEN | no |
| `/api/altas-ack`          | POST   | agente (Python)    | Bearer ALTAS_TOKEN | no |
| `/api/stripe-webhook`     | POST   | Stripe (Fase E)    | firma Stripe    | no   |

Ficheros:

```
functions/
  _shared.js               helpers (CORS, json/html, b64url, Gmail OAuth, D1, rate-limit, Bearer, uuid)
  api/subscribe.js         onRequestPost / onRequestOptions
  api/confirmar.js         onRequestGet  / onRequestOptions
  api/altas-pendientes.js  onRequestGet
  api/altas-ack.js         onRequestPost
  api/stripe-webhook.js    onRequestPost (stub 501, Fase E)
```

El esquema vive en `../schema.sql` y la config del proyecto en `../wrangler.toml`.

## Flujo (doble opt-in)

1. La web hace `POST /api/subscribe {email, nombre?, rol?, plan?}`.
2. Se inserta la fila en `altas` con `estado='pendiente_confirmacion'` y un
   `token_confirmacion` aleatorio, y se **envía un correo al usuario** (Gmail
   OAuth) con el enlace `{PUBLIC_BASE_URL}/api/confirmar?token=...`.
3. El usuario abre el enlace → `GET /api/confirmar?token=...` pasa el alta a
   `estado='confirmada'` y muestra una página HTML de éxito.
4. El agente (`06_scripts/altas_pull.py`) hace `GET /api/altas-pendientes` con
   `Authorization: Bearer <ALTAS_TOKEN>`, procesa las confirmadas y luego
   `POST /api/altas-ack {ids:[...]}`, que las marca `estado='consumida'`.

## 1. Crear la base D1

```bash
cd 07_web
npx wrangler d1 create opicus-altas
```

Copia el `database_id` que imprime el comando y pégalo en `wrangler.toml`
(campo `database_id`, reemplazando `PLACEHOLDER_DATABASE_ID`).

## 2. Aplicar el esquema

```bash
# Local (base D1 simulada en .wrangler/):
npx wrangler d1 execute DB --local --file=./schema.sql

# Remoto (producción):
npx wrangler d1 execute DB --remote --file=./schema.sql
```

## 3. Setear los secretos

Los secretos NO van en `wrangler.toml`. En producción (Pages):

```bash
npx wrangler pages secret put GMAIL_CLIENT_ID
npx wrangler pages secret put GMAIL_CLIENT_SECRET
npx wrangler pages secret put GMAIL_REFRESH_TOKEN
npx wrangler pages secret put ALTAS_TOKEN
```

Variables NO secretas (`PUBLIC_BASE_URL`, `GMAIL_INBOX`) están en
`wrangler.toml [vars]`; puedes sobrescribirlas en el dashboard de Pages.

Para `wrangler pages dev` en local, crea un fichero `.dev.vars` (NO lo subas
al repo: añádelo a `.gitignore`) con las mismas claves:

```
GMAIL_CLIENT_ID=...
GMAIL_CLIENT_SECRET=...
GMAIL_REFRESH_TOKEN=...
ALTAS_TOKEN=un-secreto-largo-aleatorio
PUBLIC_BASE_URL=http://localhost:8788
```

## 4. Probar en local

```bash
cd 07_web
npm install
npm run build          # genera dist/ (la web estática)
npx wrangler pages dev dist --d1 DB
```

`wrangler pages dev` sirve la web de `dist/` y monta las Functions de
`functions/`. Con `--d1 DB` enlaza la D1 local (recuerda aplicarle el schema
con `--local`).

### Pruebas manuales

```bash
# Alta (envía el correo de confirmación si hay credenciales Gmail):
curl -s -X POST http://localhost:8788/api/subscribe \
  -H 'Content-Type: application/json' \
  -d '{"email":"tester@example.com","nombre":"Test","plan":"beta"}'

# Confirmar (usa el token del enlace del correo; o léelo de la D1 local):
curl -s "http://localhost:8788/api/confirmar?token=EL_TOKEN"

# Leer altas confirmadas (como el agente):
curl -s http://localhost:8788/api/altas-pendientes \
  -H "Authorization: Bearer EL_ALTAS_TOKEN"

# Marcar consumidas:
curl -s -X POST http://localhost:8788/api/altas-ack \
  -H "Authorization: Bearer EL_ALTAS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"ids":["<id-de-arriba>"]}'
```

Inspeccionar la D1 local directamente:

```bash
npx wrangler d1 execute DB --local --command "SELECT id, email, estado FROM altas"
```

## Notas

- **Rate-limit best-effort**: en memoria por isolate (efímero, igual que el
  antiguo `subscribe.js` de Vercel). Frena ráfagas triviales; para un límite
  duro real haría falta Durable Objects o KV.
- **CORS** permisivo solo en `subscribe` y `confirmar` (endpoints públicos).
  `altas-pendientes`/`altas-ack` no llevan CORS y exigen Bearer; la comparación
  del token es en tiempo constante.
- **Sin credenciales Gmail** o **sin D1**, `/api/subscribe` responde
  `{ok:false, status:"email_fallback"}` y la web ofrece el alta por correo: la
  web nunca queda rota.
- **`/api/stripe-webhook`** es un stub que responde 501 hasta la Fase E. El
  contrato de activación está comentado dentro del fichero.
