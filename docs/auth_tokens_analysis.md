# Análisis Auth & Token - Petstrack

## Rol
Auth & Token Auditor.

## Alcance
- Flujo de autenticación `/api/login/` y gestión de sesiones en **Petstrack** (sistema objetivo).
- Manejo, firma y expiración de JWT (`jose@5.9.6`) y hashing de credenciales (`bcryptjs@2.4.3`).
- Almacenamiento de tokens en `localStorage` y parsing de la cabecera `Authorization`.
- Revisión defensiva y remediación RLS del esquema `db/creates/jwt.sql` en este repositorio de laboratorio.

## Evidencia revisada
- **Documentos del proyecto**: Anteproyecto de Evaluación de Seguridad y Reporte de Ejecución sobre **Petstrack** (confirma riesgo de Stored XSS con acceso a `localStorage` y parsing permisivo en `extractJWT`).
- **Archivos de este repositorio**:
  - `back/main.ts`: manejo de `storeJwt` y configuración CORS (`Access-Control-Allow-Origin: *`).
  - `db/creates/jwt.sql`: definición de tabla `public.jwt` y política inicial `allow_insert_jwt`.
  - `db/remediations/jwt_rls_remediation.sql`: script de endurecimiento de RLS y privilegios mínimos.

## Resumen de hallazgos

| ID | Contexto | Hallazgo | Categoría OWASP | Severidad |
|---|---|---|---|---|
| AT-01 | Petstrack (Objetivo) | JWT almacenado en `localStorage`, accesible desde JavaScript | A07:2025 / A01:2025 | Crítica |
| AT-02 | Petstrack (Objetivo) | Parsing permisivo de `Authorization` usando `includes('Bearer')` en `extractJWT` | A07:2025 | Baja/Media |
| AT-03 | Entorno de laboratorio | Endpoint `storeJwt` en `back/main.ts` sin autenticación y con CORS `*` | A02:2025 | Media |
| AT-04 | Entorno de laboratorio | Privilegios amplios para `anon`/`authenticated` en `public.jwt` (`db/creates/jwt.sql`) | A02:2025 | Media |

---

## Hallazgos sobre el sistema objetivo (Petstrack)

### AT-01: JWT almacenado en `localStorage`
El token de sesión se persiste en `localStorage`. Ante cualquier vulnerabilidad XSS (como renderización insegura mediante `innerHTML`), código JavaScript no autorizado puede leer el token y comprometer la sesión del usuario (Account Takeover).

**Remediación recomendada:**
- Migrar tokens de sesión a cookies con atributos `HttpOnly`, `Secure` y `SameSite=Strict` (o `Lax` según el flujo).
- Evitar almacenar tokens de sesión en `localStorage` o `sessionStorage`.
- Implementar una política Content Security Policy (CSP) estricta.
- Reemplazar asignaciones directas a `innerHTML` por `textContent` o sanitización contextual estricta.

### AT-02: Parsing permisivo de la cabecera `Authorization`
Según el reporte sobre el backend de Petstrack, la función `extractJWT` comprueba la presencia de `'Bearer'` mediante `includes()` en lugar de validar el prefijo exacto del esquema. Esto permite que cabeceras no estándar sean aceptadas por el middleware de autenticación.

**Remediación recomendada:**
- Validar estrictamente el formato `Authorization: Bearer <token>` mediante comparación exacta de prefijo (`startsWith("Bearer ")`) y validación de estructura del token.
- Rechazar con HTTP `401 Unauthorized` cualquier esquema no estándar o cabecera malformada.

### Controles del Anteproyecto pendientes de verificación en el código fuente de Petstrack
Dado que el código fuente de la aplicación objetivo **Petstrack** no reside en este repositorio, los siguientes puntos asignados al rol **Auth & Token Auditor** deben documentarse con evidencia directa del repositorio de Petstrack:
- **Solidez de `JWT_KEY`**: confirmar uso de un secreto con entropía suficiente (mínimo 256 bits para HS256), ausencia de claves hardcodeadas y procedimiento de rotación.
- **Verificación criptográfica con `jose@5.9.6`**: validar que `jwtVerify` defina explícitamente la lista blanca de algoritmos (`algorithms`) y verifique claims obligatorios (`exp`, `iss`, `aud`).
- **Expiración y revocación en `/api/login/`**: comprobar tiempos de expiración cortos, invalidación de sesión al cerrar sesión y protección contra fuerza bruta (rate limiting).
- **Fortaleza del hashing con `bcryptjs@2.4.3`**: confirmar factor de costo adecuado (al menos 10–12 rondas) y uso de comparación segura.

---

## Hallazgos y remediación en el entorno de laboratorio (este repositorio)

### AT-03: Endpoint sin autenticación y CORS permisivo (`back/main.ts`)
La función `storeJwt` procesa peticiones sin autenticación previa y las respuestas aplican `Access-Control-Allow-Origin: *`.

**Remediación recomendada:**
- Mantener el servicio aislado exclusivamente a entornos de prueba controlados y nunca desplegarlo en producción.
- Restringir `Access-Control-Allow-Origin` a orígenes explícitos de confianza y aplicar autenticación y rate limiting en el backend.

### AT-04: Endurecimiento de RLS y privilegios mínimos (`public.jwt`)
El esquema base en `db/creates/jwt.sql` contempla una política `allow_insert_jwt` abierta a los roles `anon` y `authenticated`. Para una configuración endurecida de base de datos, se debe aplicar el principio de mínimo privilegio mediante `db/remediations/jwt_rls_remediation.sql`.

**Remediación aplicada en `db/remediations/jwt_rls_remediation.sql`:**
- Mantener Row Level Security (RLS) habilitado en `public.jwt`.
- Eliminar la política permisiva `allow_insert_jwt`.
- Revocar todos los permisos sobre `public.jwt` a `public`, `anon` y `authenticated`.
- Otorgar únicamente `INSERT` y `SELECT` a `service_role`, utilizado exclusivamente desde el backend confiable sin exponer la clave en el cliente.

## Conclusión
El análisis del rol **Auth & Token** evidencia que la combinación de almacenamiento de JWT en `localStorage` y validación laxa de la cabecera `Authorization` representa el mayor riesgo de compromiso de cuentas en Petstrack. La mitigación integral requiere cookies `HttpOnly`/`Secure`/`SameSite`, validación estricta del prefijo `Bearer` y algoritmos en `jose`, CSP, prevención de XSS y aplicación estricta de RLS con mínimo privilegio en base de datos.
