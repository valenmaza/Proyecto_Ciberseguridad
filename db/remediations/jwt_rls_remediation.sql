-- ============================================================
-- Remediación: tabla public.jwt
-- Rol: Auth & Token Auditor
-- Objetivo:
--   Evitar que public, anon o authenticated inserten o lean tokens JWT.
--   El acceso debe quedar restringido únicamente a service_role
--   desde un backend confiable.
-- ============================================================

alter table public.jwt enable row level security;

drop policy if exists "allow_insert_jwt" on public.jwt;

-- Sin policies para anon/authenticated y sin privilegios heredados de public.
revoke all on table public.jwt from public, anon, authenticated;

-- service_role se usa solo desde backend confiable.
grant insert, select on table public.jwt to service_role;

-- Recomendaciones adicionales:
-- 1. No exponer DB_KEY (especialmente service_role) en el frontend.
-- 2. Rotar JWT_KEY si se sospecha compromiso de sesiones.
