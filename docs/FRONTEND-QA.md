# QA manual del frontend

## Preparación

1. Ejecutar `npm run db:up`, `npm run db:migrate` y `npm run db:seed`.
2. Arrancar la API con `npm run dev:api`.
3. En otra terminal, arrancar el frontend con `npm run dev:web`.
4. Abrir `http://localhost:5173`.

## Flujos a verificar

| Flujo | Resultado esperado |
| --- | --- |
| Cliente: registro e inicio de sesión | La sesión se conserva al recargar y el menú muestra opciones de CLIENT. |
| Farmacia: inventario | Un usuario PHARMACY consulta y actualiza solo el inventario de su farmacia; el stock bajo se resalta. |
| Farmacia: actividad en vivo | La vista En vivo abre un stream autenticado y muestra reservas o cambios de inventario. |
| Administración: moderación | Un ADMIN crea una farmacia PENDING, filtra por estado y cambia su estado mediante la tabla. |
| Seguridad de rutas | CLIENT y PHARMACY no pueden entrar en `/admin/pharmacies`; CLIENT y ADMIN no pueden entrar en las rutas de farmacia. |

## Build de producción

Ejecutar `npm run build:web` y `npm run lint:web`. Los avisos de Oxlint deben revisarse, pero no deben aparecer errores.

## Despliegue Vercel

Configurar el directorio raíz como `apps/web` y definir `VITE_API_URL` con la URL pública de la API Render. El archivo `apps/web/vercel.json` incluye la reescritura necesaria para rutas de React Router.

## Creación de cuentas PHARMACY

El endpoint `POST /api/pharmacies/:id/users` ya está disponible en la API (rol
ADMIN). La interfaz de alta desde `AdminPharmaciesPage` sigue pendiente como
parte del Sprint 14.
