# Análisis Auth & Token - Petstrack

## Rol
Auth & Token Auditor.

## Alcance
- Flujo de autenticación `/api/login`.
- Manejo de JWT en frontend y backend.
- Almacenamiento de tokens en `localStorage`.
- Parsing de cabecera `Authorization`.
- Esquema `db/creates/jwt.sql` usado como colector del PoC.

## Evidencia revisada
- `main.ts`: función `storeJwt`, CORS con `Access-Control-Allow-Origin: *`.
- `jwt.sql`: tabla `public.jwt` y policy `allow_insert_jwt`.
- `exploit.html`: exfiltración de `localStorage.getItem('pettrack_token')`.
- `exploit.sh`: login, creación de mascota con payload y compartición.
- Reporte de ejecución: confirma Stored XSS y robo de JWT.

## Hallazgos

| ID | Hallazgo | Categoría | Severidad |
|---|---|---|---|
| AT-01 | JWT almacenado en `localStorage`, accesible desde JavaScript | A07:2025 / A01:2025 | Crítica |
| AT-02 | Parsing permisivo de `Authorization` usando `includes('Bearer')` | A07:2025 | Baja/Media |
| AT-03 | Colector `storeJwt` sin autenticación y CORS `*` | A02:2025 | Media |
| AT-04 | `jwt.sql` no habilitaba RLS explícitamente ni limitaba columnas | A02:2025 | Media |

## AT-01: JWT en localStorage
El token se guarda en `localStorage`. Cualquier XSS puede leerlo y exfiltrarlo.
Impacto: secuestro de sesión y Account Takeover.

Recomendación:
- Usar cookies `HttpOnly`, `Secure`, `SameSite=Strict/Lax`.
- Evitar `localStorage` para tokens de sesión.
- Implementar CSP estricta.
- Sanitizar `innerHTML` o usar `textContent`.

## AT-02: Parsing permisivo de Authorization
La rutina `extractJWT` valida `Bearer` con `includes()` en lugar de prefijo exacto.
Impacto: aceptación de formatos no estándar como `X-Bearer <TOKEN>`.

Recomendación:
- Validar estrictamente `Authorization: Bearer <token>`.
- Rechazar esquemas alternativos.
- Usar comparación de prefijo exacta.

## AT-03: Colector sin autenticación
`storeJwt` inserta tokens recibidos por query string sin autenticación.
Impacto: cualquiera puede enviar tokens al colector si conoce la URL.

Recomendación:
- Restringir el colector a laboratorio.
- Agregar rate limit y autenticación temporal.
- No exponerlo en producción.

## AT-04: Esquema jwt.sql
El esquema original no habilitaba RLS explícitamente ni tenía restricciones de longitud.
Se corrigió en `db/creates/jwt.sql`.

Recomendación:
- Mantener RLS habilitado.
- Permitir solo `INSERT` para `anon` en el colector del PoC.
- Revocar `SELECT/UPDATE/DELETE`.
- Usar `service_role` solo desde backend.

## Conclusión
El vector Auth & Token confirma que el robo de JWT en `localStorage` permite suplantación de sesión. La remediación debe combinar cookies HttpOnly, parsing estricto de `Authorization`, CSP y RLS correctamente configurado.