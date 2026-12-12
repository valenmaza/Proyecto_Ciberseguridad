# Backend — Servidor de recepción (Infra & Config)

**Parte:** Infra & Config / servidor y CORS — *Javier Bonilla*

`main.ts` es el servidor de recepción ("buzón") desplegado en Deno Deploy que
recibe los datos exfiltrados durante la cadena de ataque y los almacena en
Supabase (PostgreSQL):

- `GET /?jwt=<token>` → guarda el JWT robado en la tabla `jwt`, decodificando su
  fecha de expiración (`exp`) cuando está presente.
- `GET /?number=&name=&exp=&cvv=` → guarda los datos de tarjeta capturados por la
  página de pago falsa en la tabla `cards`.

Las credenciales de la base de datos se leen de variables de entorno (`DB_URL`,
`DB_KEY`) y nunca se versionan: `.env` está en `.gitignore`.

## Hallazgos de infraestructura (análisis ofensivo)

- **CORS abierto de par en par** (`Access-Control-Allow-Origin: *`): permite que
  cualquier origen externo le hable a la API, justo lo que necesita el token
  robado para ser enviado desde el navegador de la víctima.
- **Endpoint `/health` sin autenticación:** respondía sin pedir credenciales y
  revelaba el estado de la conexión a la base de datos.
- **Cabeceras de seguridad ausentes:** su presencia habría frenado buena parte
  de la cadena de ataque.

## Remediación propuesta

- Restringir CORS únicamente a los dominios propios.
- Exigir autenticación y proteger los endpoints de diagnóstico (`/health`).
- Añadir cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, etc.).
- No almacenar el JWT en `localStorage`; usar cookies seguras (`HttpOnly`,
  `Secure`) para que el código inyectado no pueda leerlo.

> Laboratorio académico autorizado. El objetivo (Petstrack) se evalúa con fines
> educativos siguiendo la metodología PTES y OWASP Top 10:2025.
