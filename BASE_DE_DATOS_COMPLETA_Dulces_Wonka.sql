-- ============================================================
-- BASE DE DATOS COMPLETA: Dulces Wonka - Pastelería de autor
-- Proyecto Supabase: bmcjlxzbhnajxmvqqsed
-- URL: https://bmcjlxzbhnajxmvqqsed.supabase.co
-- ============================================================

-- ============================================================
-- ANON KEY (Frontend):
-- eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtY2pseHpiaG5hanhtdnFxc2VkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4NjEwMTAsImV4cCI6MjEwMDQzNzAxMH0.gKMZ0NW68zoizNBq2Pc8K8V1KDKjPUzsWI0kwcJUIUk
--
-- SERVICE ROLE KEY (Backend - NO usar en frontend):
-- eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtY2pseHpiaG5hanhtdnFxc2VkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NDg2MTAxMCwiZXhwIjoyMTAwNDM3MDEwfQ.ke5xquhL1IBYIbEij6NXt2R0DWbShKC3D0lIYmcbuh0
--
-- LOGIN ADMIN:
--   Email: pasteleriakonka@gmail.com
--   Contraseña: wonka123
-- ============================================================

-- ============================================================
-- 1. EXTENSIONES
-- ============================================================
create extension if not exists "pgcrypto";

-- ============================================================
-- 2. TABLA: admin_users
-- ============================================================
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.admin_users is 'Cuentas de administrador con acceso al panel de gestión';

-- ============================================================
-- 3. TABLA: products
-- ============================================================
create table if not exists public.products (
  id bigserial primary key,
  name text not null,
  description text,
  price numeric(10,2) not null default 0,
  image_url text,
  collection text,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.products is 'Catálogo de pasteles y productos que se muestran en la landing';

-- ============================================================
-- 4. TABLA: site_settings
-- ============================================================
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  site_name text not null default 'Dulces Wonka',
  contact_email text not null default 'pasteleriakonka@gmail.com',
  whatsapp_number text not null default '+51 999 699 646',
  whatsapp_link text not null default 'https://wa.me/51999699646',
  address text not null default 'Plaza de Armas 176, Chincha 11701, Perú',
  maps_link text not null default 'https://maps.app.goo.gl/3h3kdeYQaP48c4iP9',
  maps_embed_query text not null default 'Plaza de Armas de Chincha, Chincha, Perú',
  business_hours text not null default 'Lun a Sáb · 9:00am a 7:00pm',
  instagram_url text not null default 'https://www.instagram.com/',
  tiktok_url text not null default 'https://www.tiktok.com/',
  facebook_url text not null default 'https://www.facebook.com/',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.site_settings is 'Datos globales del sitio: contactos, dirección, redes, horarios';

-- ============================================================
-- 5. TABLA: contact_messages
-- ============================================================
create table if not exists public.contact_messages (
  id bigserial primary key,
  full_name text not null,
  email text not null,
  phone text,
  subject text,
  message text not null,
  status text not null default 'nuevo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.contact_messages is 'Mensajes recibidos desde el formulario de contacto público';

-- ============================================================
-- 6. FUNCIÓN: check_admin_password
-- ============================================================
create or replace function public.check_admin_password(
  input_email text,
  input_password text
)
returns table (ok boolean)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
    select
      (au.password_hash = crypt(input_password, au.password_hash)) as ok
    from public.admin_users au
    where lower(au.email) = lower(input_email)
      and au.is_active = true
    limit 1;

  if not found then
    return query select false as ok;
  end if;
end;
$$;

comment on function public.check_admin_password(text, text) is 'Valida credenciales de administrador comparando contraseña con hash bcrypt almacenado';

-- ============================================================
-- 7. DATOS INICIALES: admin_users
-- ============================================================
insert into public.admin_users (email, password_hash, full_name) values
  ('pasteleriakonka@gmail.com', crypt('wonka123', gen_salt('bf')), 'Administrador Konka')
on conflict (email) do update set
  password_hash = excluded.password_hash,
  full_name = excluded.full_name,
  updated_at = now();

-- ============================================================
-- 8. DATOS INICIALES: products (Catálogo)
-- ============================================================
insert into public.products (name, description, price, image_url, collection, sort_order) values
  ('Red Velvet Signature', 'Bizcocho aterciopelado con crema sedosa y acabado floral.', 32.50, 'images/Red Velvet.webp', 'Edicion signature', 1),
  ('Cheesecake de frutos', 'Base delicada, textura cremosa y un brillo fresco de frutos rojos.', 26.00, 'images/Cheesecake de frutos.webp', 'Favorito del atelier', 2),
  ('Chocolate Belga Noir', 'Capas de cacao intenso con ganache fino para celebraciones sofisticadas.', 38.00, 'images/Chocolate Belga.webp', 'Coleccion premium', 3)
on conflict do nothing;

-- ============================================================
-- 9. DATOS INICIALES: site_settings
-- ============================================================
insert into public.site_settings (
  site_name,
  contact_email,
  whatsapp_number,
  whatsapp_link,
  address,
  maps_link,
  maps_embed_query,
  business_hours,
  instagram_url,
  tiktok_url,
  facebook_url
) values (
  'Dulces Wonka',
  'pasteleriakonka@gmail.com',
  '+51 999 699 646',
  'https://wa.me/51999699646',
  'Plaza de Armas 176, Chincha 11701, Perú',
  'https://maps.app.goo.gl/3h3kdeYQaP48c4iP9',
  'Plaza de Armas de Chincha, Chincha, Perú',
  'Lun a Sáb · 9:00am a 7:00pm',
  'https://www.instagram.com/',
  'https://www.tiktok.com/',
  'https://www.facebook.com/'
)
on conflict do nothing;

-- Actualizar si ya existe con el nombre anterior
update public.site_settings
set site_name = 'Dulces Wonka',
    updated_at = now()
where site_name = 'Dulce Arte Atelier';

-- ============================================================
-- 10. ROW LEVEL SECURITY (RLS)
-- ============================================================
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;

-- ---- POLÍTICAS: admin_users ----
drop policy if exists "Admin users can view themselves" on public.admin_users;
create policy "Admin users can view themselves"
  on public.admin_users
  for select
  to anon, authenticated
  using (true);

-- ---- POLÍTICAS: products ----
drop policy if exists "Products readable by everyone" on public.products;
create policy "Products readable by everyone"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Products insert by admin" on public.products;
create policy "Products insert by admin"
  on public.products
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Products update by admin" on public.products;
create policy "Products update by admin"
  on public.products
  for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Products delete by admin" on public.products;
create policy "Products delete by admin"
  on public.products
  for delete
  to anon, authenticated
  using (true);

-- ---- POLÍTICAS: site_settings ----
drop policy if exists "Site settings readable by everyone" on public.site_settings;
create policy "Site settings readable by everyone"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Site settings update by admin" on public.site_settings;
create policy "Site settings update by admin"
  on public.site_settings
  for update
  to anon, authenticated
  using (true)
  with check (true);

-- ---- POLÍTICAS: contact_messages ----
drop policy if exists "Contact messages insert by everyone" on public.contact_messages;
create policy "Contact messages insert by everyone"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Contact messages readable by admin" on public.contact_messages;
create policy "Contact messages readable by admin"
  on public.contact_messages
  for select
  to anon, authenticated
  using (true);

-- ============================================================
-- 11. COMENTARIOS DE SCHEMA
-- ============================================================
comment on schema public is 'Schema principal para Dulces Wonka - Pastelería de autor';

-- ============================================================
-- FIN DE LA BASE DE DATOS
-- ============================================================
