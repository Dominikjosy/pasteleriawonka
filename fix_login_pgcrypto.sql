-- ============================================================
-- FIX: Instalar pgcrypto correctamente + arreglar login
-- ============================================================

-- 1. Asegurar que pgcrypto exista en el schema public (o referenciarlo con schema)
create extension if not exists "pgcrypto" with schema public;

-- 2. Borrar función vieja (usa crypt sin schema y falla)
drop function if exists public.check_admin_password(text, text);
drop table if exists public.admin_users cascade;

-- 3. Recrear tabla admin_users
create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.admin_users is 'Cuentas de administrador con acceso al panel de gestión';

-- 4. Insertar usuario (IMPORTANTE: usar public.crypt explícitamente)
insert into public.admin_users (email, password_hash, full_name)
values (
  'pasteleriakonka@gmail.com',
  public.crypt('wonka123', public.gen_salt('bf')),
  'Administrador Konka'
);

-- 5. FUNCIÓN check_admin_password (usa public.crypt / public.gen_salt)
create or replace function public.check_admin_password(
  input_email text,
  input_password text
)
returns table (ok boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
  v_active boolean;
begin
  select password_hash, is_active
    into v_hash, v_active
    from public.admin_users
   where lower(email) = lower(input_email)
   limit 1;

  if not found or v_active = false then
    return query select false as ok;
    return;
  end if;

  -- Referencia EXPLÍCITA a public.crypt (soluciona error "function crypt does not exist")
  return query select (v_hash = public.crypt(input_password, v_hash)) as ok;
end;
$$;

comment on function public.check_admin_password(text, text)
  is 'Valida credenciales de administrador con bcrypt';

-- 6. RLS
alter table public.admin_users enable row level security;

drop policy if exists "Admin users can view themselves" on public.admin_users;
create policy "Admin users can view themselves"
  on public.admin_users for select
  to anon, authenticated using (true);

-- ============================================================
-- ✅ TEST: Descomenta para probar en el SQL Editor:
--   select * from public.check_admin_password('pasteleriakonka@gmail.com', 'wonka123');
--   (debe devolver ok = true)
-- ============================================================
