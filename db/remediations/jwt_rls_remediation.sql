-- ============================================================
-- Remediación: tabla public.jwt
-- Rol: Auth & Token Auditor
-- Objetivo:
--   Evitar que anon/authenticated inserten o lean tokens JWT.
--   El colector debe usar service_role o una función controlada.
-- ============================================================

alter table public.jwt enable row level security;

drop policy if exists "allow_insert_jwt" on public.jwt;

-- Sin policies para anon/authenticated: quedan bloqueados por RLS.
revoke all on table public.jwt from anon, authenticated;

-- service_role se usa solo desde backend confiable.
grant insert on table public.jwt to service_role;
grant select on table public.jwt to service_role;

-- Recomendación adicional:
-- no exponer DB_KEY en frontend y rotar JWT_KEY si se sospecha compromiso.