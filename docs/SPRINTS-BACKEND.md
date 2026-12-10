# Plan de sprints — Stock for PYMEs (backend-first)

Mapa de trabajo del proyecto. Cada sprint define primero su parte de
base de datos y después la API que la usa.

## Estado actual

- **Sprint 0 — Fundaciones** ✅ (monorepo, Express, health, Docker/PostgreSQL, Prisma, config)
- **Sprint 1 — Modelo de datos** ✅ (schema completo, migración `init`, cliente)
- **Sprint 2 — Autenticación** ✅ (integrado en `develop`)
- **Sprint 3 — Catálogo e inventario** ✅ (integrado en `develop`)
- **Sprint 4 — Buscador / comparador** ✅ (rama `feature/searchandpurchase`)
- **Sprint 5 — Reservas y concurrencia** ✅ (rama `feat/reservations`)
- **Sprint 6 — Eventos en vivo (SSE)** ✅ (rama `feat/live-events`)
- **Sprint 7 — Calidad** ✅ (tests Vitest + Supertest, seeds, scripts; CI opcional fuera de alcance)
- **Sprint 8 — Despliegue** ✅ preparado (Dockerfile, `render.yaml`, `migrate deploy` al arrancar, `docs/DEPLOY.md`); el deploy efectivo en Render es manual y queda pendiente de ejecutar en la plataforma

---

## Sprint 2 — Autenticación y seguridad ✅

**Base de datos:** cambios aplicados en esta rama:
- `enum UserRole` (`CLIENT`, `PHARMACY`, `ADMIN`); `User.role` pasa de `String` a
  `UserRole` (migración `20261101113856_user_role_enum`).
- `User.phone` (`String?`, migración `20261101114643_add_user_phone`).

**API:**
- `POST /api/auth/register` (solo `CLIENT`; el intento de crear `PHARMACY`
  devuelve `403`; `ADMIN` no es autoregistrable)
- `POST /api/auth/login` → JWT (HS256, 8 h)
- `GET /api/auth/me` → usuario autenticado (`requireAuth`)
- `POST /api/pharmacies` protegido con `requireAuth` + `requireRole('ADMIN')`
- `POST /api/pharmacies/:id/users` (rol `ADMIN`): única vía para crear cuentas
  `PHARMACY`, ya vinculadas a la farmacia verificada; evita que un usuario
  reclame una farmacia ajena desde el registro público.
- Middleware `requireAuth` + `requireRole`
- Rate limiting en `/register` y `/login` con `express-rate-limit` (responde 429)
- Helpers: hash con `bcryptjs` (10 rounds), firma/verificación con `jsonwebtoken`
  y validación del payload con Zod
- Usuario admin inicial: `npm run db:admin` (`prisma/seed-admin.ts`); credenciales
  configurables con `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_NAME`

**Criterio de hecho:** ✅ verificado — registro y login funcionan; `GET /api/auth/me`
responde 401 sin token y `POST /api/pharmacies` responde 403 con rol CLIENT y 201
con rol ADMIN.

---

## Sprint 3 — Catálogo e inventario ✅

**Base de datos:** modelos nuevos (migración `20261104204039_catalog_inventory`):
- `Category` (`name` único) y `Product` (`categoryId?` opcional, índices en `name` y
  `categoryId`).
- `Inventory`: stock y precio por farmacia+producto, con
  `UNIQUE (pharmacyId, productId)` e `Inventory.version`.
- `CHECK (stock >= 0)` y `CHECK (price >= 0)` añadidos a mano en el SQL de la
  migración (Prisma no los genera).
- `Product.ean` se añadió después (migración
  `20261130000000_add_product_ean_and_pharmacy_status`): filtro `?ean=` en
  `GET /api/products` y campo `productEan` en los resultados de `GET /api/search`.
- `Product.requiresPrescription` (`Boolean`, por defecto `false`): los productos
  con receta siguen visibles en el catálogo y el buscador, pero no se pueden
  reservar (RDL 1/2015).

**API:**
- `GET /api/products` (público; filtros `q` y `categoryId`)
- `GET /api/inventory` y `PUT /api/inventory`:
  - `GET`: rol `PHARMACY` (su propia farmacia) o `ADMIN` (`?pharmacyId=`).
  - `PUT`: solo `PHARMACY`; el `pharmacyId` sale del JWT, nunca del body.
  - `upsert` por `(pharmacyId, productId)`; `version` se incrementa en cada update.
- Seed idempotente: `npm run db:seed` (categorías, productos, farmacias e inventario
  de demo).

**Criterio de hecho:** ✅ verificado — sin token `401`, rol `CLIENT` `403`, una
farmacia no ve ni escribe el inventario de otra, `stock: -1` da `400` por Zod y
`23514` (CHECK) si se intenta saltar la API.

---

## Sprint 4 — Buscador / comparador ✅

**Base de datos:** sin tablas nuevas. Se explotan los índices existentes
(`products.categoryId`, `inventory(pharmacyId)` y `@@unique([pharmacyId, productId])`)
y se añaden dos índices nuevos:

- `pharmacies.cp` (B-tree) para el filtro por código postal
  (migración `20261109230000_add_pharmacy_cp_index`).
- `products.name` con **GIN + `pg_trgm`** para acelerar búsquedas
  `ILIKE '%texto%'` (migración `20261109233000_add_product_name_trgm_index`).

**API:**
- `GET /api/search?q=&cp=&pharmacyId=&categoryId=&sort=price_asc|price_desc&limit=&offset=`
  - JOIN `Inventory → Product/Pharmacy`, orden por precio.
  - Solo devuelve farmacias `APPROVED`; las `PENDING` y `REJECTED` no aparecen
    en el comparador.
  - Incluye productos con `stock = 0` (`stock >= 0`), para que el cliente vea
    que esa farmacia no tiene disponibilidad.
  - Devuelve `productEan` y `requiresPrescription` en cada fila.
  - `limit` entre 1 y 100 (por defecto 20) y `offset` >= 0 (por defecto 0).
  - Validación de UUID para `pharmacyId` y `categoryId`; 400 si son inválidos.
- Adaptador Prisma en `src/search/prisma-search-repository.ts`, separado del
  router mediante el puerto `SearchRepository`.
- Pruebas con Vitest + Supertest: contrato HTTP, montaje real de la ruta en la
  app y mapeo del adaptador (18 pruebas en total).

**Criterio de hecho:** ✅ verificado — devuelve filas comparativas por farmacia,
ordena por precio, pagina resultados y usa índices para `cp` y búsqueda por
texto (`pg_trgm`).

---

## Sprint 5 — Reservas y concurrencia (el núcleo ROPO) ✅

**Base de datos:** modelos `ReservationGroup` y `Reservation` (migración
`20261106204507_reservations`):
- Enums `ReservationStatus` (`PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED`,
  `PICKED_UP`, `NOT_PICKED_UP`) y `ReservationGroupStatus` (`CONFIRMED`,
  `PARTIALLY_PICKED_UP`, `PICKED_UP`, `CANCELLED`, `EXPIRED`).
- `CHECK (quantity > 0)` en `reservations` (añadido en la migración).
- Índices `(pharmacyId, status)` y `(status, expiresAt)` en ambas tablas.

**API:**
- `POST /api/reservations/groups` (carrito de una farmacia, rol `CLIENT`).
  Responde `409` si la farmacia no está `APPROVED` o si algún producto requiere
  receta (`requiresPrescription`), y también si no hay stock suficiente.
- `GET /api/reservations/groups` (cliente: las suyas; farmacia: las de su
  farmacia; admin: todas)
- `POST /api/reservations/groups/:id/pickup` (total o parcial; restaura el stock
  de las líneas no recogidas; rol `PHARMACY` o `ADMIN`)
- `POST /api/reservations/groups/:id/cancel` (cancela líneas o el grupo completo)
- Job de expiración cada 60 s que marca `EXPIRED` y devuelve stock.
- TTL de reserva: **30 minutos**.

**Concurrencia (clave):** transacción + `SELECT … FOR UPDATE` sobre `inventory`,
validar stock, descontar, insertar reserva y `COMMIT`. Las líneas se bloquean en
orden estable por `productId` para evitar deadlocks.

**Criterio de hecho:** ✅ verificado — dos reservas simultáneas de la última
unidad devuelven `201` y `409`, el stock nunca queda negativo, y cancelar o
expirar restaura el stock.

---

## Sprint 6 — Eventos en vivo (SSE) ✅

**Base de datos:** sin cambios (capa API pura).

**API:**
- `GET /api/events/pharmacy` (stream `text/event-stream`) para el panel de
  farmacia, protegido con `requireAuth` + `requireRole('PHARMACY', 'ADMIN')`.
  `PHARMACY` recibe los eventos de su propia farmacia (del JWT); `ADMIN` debe
  indicar `?pharmacyId=`.
- Bus de eventos en memoria por `pharmacyId` (`src/events/hub.ts`), con
  `subscribe` / `publish` / `unsubscribe` y entrega aislada por farmacia.
- Eventos publicados desde los flujos existentes:
  - `reservation.created` → `POST /api/reservations/groups`
  - `reservation.updated` → pickup, cancelación y job de expiración
  - `inventory.updated` → `PUT /api/inventory`
- Helpers SSE (`src/events/sse.ts`): cabeceras `text/event-stream`, escritura de
  eventos y keepalive (`: ping`, configurable con `SSE_HEARTBEAT_MS`, por defecto
  20 s) con limpieza al desconectar.
- La conexión se mantiene viva; al cerrar el cliente se desuscribe y se detiene
  el heartbeat (sin fugas).

**Criterio de hecho:** ✅ verificado — el panel de farmacia recibe los cambios
de reservas y stock sin recargar; los eventos se limitan a la farmacia correcta
y desconectar limpia el suscriptor.

---

## Sprint 7 — Calidad ✅

- `vitest` + `supertest` en `apps/api/tests/` (10 archivos, 78 tests):
  - `quality.test.ts` — smoke de health, login, 401 sin token y 403 con rol `CLIENT`.
  - `auth.test.ts` — registro público solo `CLIENT` (403 para `PHARMACY`) y alta de cuentas de farmacia por `ADMIN`.
  - `reservations.test.ts` — 409 por stock insuficiente, creación de grupo, recogida total/parcial, cancelación y restauración de stock; 409 en farmacia no aprobada y en productos con receta.
  - `expireReservations.test.ts` — job de expiración (TTL 30 min) marca `EXPIRED` y devuelve el stock.
  - `events.test.ts` / `hub.test.ts` — SSE: permisos, eventos aislados por farmacia, publicación desde reservas/inventario y limpieza al desconectar.
  - `pharmacies.test.ts` — listado con filtro `status`, `GET /:id`, `POST /` (solo `ADMIN`), `PATCH /:id` y `POST /:id/users`.
  - `search.test.ts` / `search-repository.test.ts` / `app.test.ts` — contrato HTTP del buscador, mapeo del adaptador Prisma (solo farmacias `APPROVED`), montaje de rutas con fallback 404.
  - Ejecución: `npm test` (raíz) o `npm run test -w @stock-pymes/api`; `npm run test:watch` en modo watch. No necesitan base de datos (Prisma simulado).
- Seed reproducible: `npm run db:seed` (`prisma/seed.ts`) y `npm run db:admin` (`prisma/seed-admin.ts`).
- Scripts: `test`, `typecheck` (`tsc -p tsconfig.test.json`), `build`, `prisma:deploy`.
- **Incidencias de pruebas de sistema (2026-12-06):** ✅ resueltas — CP-33
  (`:id` no UUID en pickup/cancel devuelve `400`), CP-34 (registro público solo
  `CLIENT`), CP-35 (buscador y reservas solo con farmacias `APPROVED`), CP-36
  (`requiresPrescription` bloquea reservas) e INC-05 (la API sale con código 1
  y mensaje claro si el puerto está ocupado).
- CI (GitHub Actions): **opcional, fuera de alcance** — no hay `.github/workflows` en el repo.

**Criterio de hecho:** ✅ verificado — `npm test` (10 archivos / 78 tests pasando)
y `npm run typecheck -w @stock-pymes/api` (exit 0) ejecutados el 2026-12-10 en
`develop`.

---

## Sprint 8 — Despliegue ✅ (preparado)

- `apps/api/Dockerfile`: build multi-stage sobre `node:20-alpine`; instala OpenSSL
  (Prisma lo necesita para PostgreSQL), genera el cliente, compila con
  `npm run build` y arranca con `prisma migrate deploy` + `node dist/index.js`,
  de modo que las migraciones se aplican antes de servir tráfico.
- `render.yaml` (Blueprint): servicio web `stock-for-pymes-api` (runtime docker,
  `healthCheckPath: /api/health`) + base de datos `stock-for-pymes-db`. Variables:
  `DATABASE_URL` enlazada a la DB, `JWT_SECRET` generado por Render,
  `JWT_EXPIRES_IN=8h`, `API_PORT=3000`, `API_HOST=0.0.0.0`, `NODE_ENV=production`
  y `CORS_ORIGIN` pendiente de sincronizar (URL del frontend).
- Variables de entorno documentadas en `docs/DEPLOY.md` y `.env.example`;
  `migrate deploy` en el arranque (ver `CMD` del Dockerfile).
- Documentación final: `docs/openapi.yaml` (contrato), `docs/requests.http`
  (REST Client), `.env.example` y `README.md` actualizados.
- Pendiente manual (no automatizable desde el repo): crear el Blueprint en Render,
  fijar `CORS_ORIGIN` y desplegar; verificación post-deploy con
  `curl https://<api-url>/api/health`. El deploy del frontend en Vercel queda para
  cuando exista `apps/web`.

**Criterio de hecho:** ✅ verificado — `npm run build -w @stock-pymes/api` compila
sin errores (2026-12-05) y el Dockerfile, `render.yaml` y `docs/DEPLOY.md` son
consistentes entre sí; la ejecución en Render es el único paso pendiente y es
manual.

---

## Después del backend (frontend, por bloques)

El detalle completo está en `docs/SPRINTS-FRONTEND.md`:

- **Sprint 9:** fundaciones y autenticación
- **Sprint 10:** home, buscador y comparador
- **Sprint 11:** farmacias y mapa
- **Sprint 12:** carrito y reservas
- **Sprint 13:** panel de farmacia
- **Sprint 14:** admin, QA y despliegue

---

## Decisiones cerradas

1. **TTL de reservas:** ✅ decidido — 30 minutos.
2. **`Product.ean`:** ✅ implementado — columna única `ean` en `products` (migración
   `20261130000000_add_product_ean_and_pharmacy_status`), filtro `?ean=` en
   `GET /api/products` y `productEan` en `GET /api/search`.
3. **Aprobación de farmacias:** ✅ implementada — `PharmacyStatus`
   (`PENDING`/`APPROVED`/`REJECTED`), filtro `?status=` en `GET /api/pharmacies`
   y `PATCH /api/pharmacies/:id` (rol `ADMIN`).
4. **Express 5 vs 4:** ✅ decidido — se mantiene Express 5.
5. **CHECK constraints:** ✅ decidido — se aplican en migraciones SQL manuales.
6. **Productos con receta:** ✅ implementado — `Product.requiresPrescription`;
   visibles en catálogo/buscador pero no reservables (RDL 1/2015).

## Recomendación inmediata

**Sprints 0–8 cerrados** ✅: backend completo (modelo de datos, auth, catálogo,
inventario, buscador, reservas con concurrencia, SSE, calidad y despliegue
preparado). El siguiente bloque es el **frontend** (sprints 9–14 en
`docs/SPRINTS-FRONTEND.md`), que puede desarrollarse en local contra la API con
`npm run dev:api` (el CORS ya contempla `http://localhost:5173`). Antes de
exponer el servicio en producción, ejecutar manualmente el Blueprint de
`render.yaml` en Render, fijar `CORS_ORIGIN` y comprobar `GET /api/health`.
