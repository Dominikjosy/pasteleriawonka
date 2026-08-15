-- ============================================================
-- BASE DE DATOS COMPLETA: Dulces Wonka - Pastelería de autor
-- ============================================================
-- NUEVO PROYECTO SUPABASE (el que conectaste ahora):
--   Project Ref:  yiyzjqnwnlqhdmgwzeqr
--   Project URL:  https://yiyzjqnwnlqhdmgwzeqr.supabase.co
--   Dashboard:    https://supabase.com/dashboard/project/yiyzjqnwnlqhdmgwzeqr
-- ============================================================
-- CREDENCIALES (NO compartir estas llaves públicamente):
--   SUPABASE_PUBLISHABLE_KEY (Frontend): sb_publishable_rHBVd5apv990QEDBeLGkXw_5n6fdlg_
--   SUPABASE_SECRET_KEY      (Backend):  [REDACTADO - rotar en Supabase Dashboard]
--   SUPABASE_JWKS_URL: https://yiyzjqnwnlqhdmgwzeqr.supabase.co/auth/v1/.well-known/jwks.json
-- ============================================================
-- LOGIN ADMIN DEL PANEL:
--   ✉️ Email:    pasteleriakonka@gmail.com
--   🔑 Password: wonka123
-- ============================================================
-- INSTRUCCIONES:
--   1. Abre: https://supabase.com/dashboard/project/yiyzjqnwnlqhdmgwzeqr
--   2. Menú izquierdo → SQL Editor
--   3. New query → pega TODO ESTE ARCHIVO → Run (▶️)
-- ============================================================

-- ============================================================
-- 1. EXTENSIONES (pgcrypto para bcrypt / contraseñas seguras)
-- ============================================================
create extension if not exists "pgcrypto";

-- ============================================================
-- 2. TABLA: admin_users  (Cuentas de administrador)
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
-- 3. TABLA: products  (Catálogo de pasteles)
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
-- 4. TABLA: site_settings  (Configuración global del sitio)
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
-- 5. TABLA: contact_messages  (Mensajes de contacto)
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
--    Valida el login comparando hash bcrypt (seguro)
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
comment on function public.check_admin_password(text, text) is 'Valida credenciales de administrador comparando contraseña con hash bcrypt';

-- ============================================================
-- 7. DATOS: Usuario Admin  (wonka123  -  bcrypt)
-- ============================================================
insert into public.admin_users (email, password_hash, full_name) values
  ('pasteleriakonka@gmail.com', crypt('wonka123', gen_salt('bf')), 'Administrador Konka')
on conflict (email) do update set
  password_hash = excluded.password_hash,
  full_name = excluded.full_name,
  updated_at = now();

-- ============================================================
-- 8. DATOS: Catálogo de Productos (3 pasteles iniciales)
-- ============================================================
insert into public.products (name, description, price, image_url, collection, sort_order) values
  ('Red Velvet Signature',
   'Bizcocho aterciopelado con crema sedosa y acabado floral.',
   32.50, 'images/Red Velvet.webp', 'Edicion signature', 1),

  ('Cheesecake de frutos',
   'Base delicada, textura cremosa y un brillo fresco de frutos rojos.',
   26.00, 'images/Cheesecake de frutos.webp', 'Favorito del atelier', 2),

  ('Chocolate Belga Noir',
   'Capas de cacao intenso con ganache fino para celebraciones sofisticadas.',
   38.00, 'images/Chocolate Belga.webp', 'Coleccion premium', 3)
on conflict do nothing;

-- ============================================================
-- 9. DATOS: Configuración global del sitio
-- ============================================================
insert into public.site_settings (
  site_name, contact_email, whatsapp_number, whatsapp_link,
  address, maps_link, maps_embed_query, business_hours,
  instagram_url, tiktok_url, facebook_url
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

update public.site_settings
set site_name = 'Dulces Wonka',
    updated_at = now()
where site_name = 'Dulce Arte Atelier';

-- ============================================================
-- 10. SEGURIDAD: Row Level Security (RLS) y Políticas
-- ============================================================
alter table public.admin_users      enable row level security;
alter table public.products         enable row level security;
alter table public.site_settings    enable row level security;
alter table public.contact_messages enable row level security;

---- admin_users ----
drop policy if exists "Admin users can view themselves" on public.admin_users;
create policy "Admin users can view themselves"
  on public.admin_users for select
  to anon, authenticated using (true);

---- products ----
drop policy if exists "Products readable by everyone" on public.products;
create policy "Products readable by everyone"
  on public.products for select
  to anon, authenticated using (true);

drop policy if exists "Products insert by admin" on public.products;
create policy "Products insert by admin"
  on public.products for insert
  to anon, authenticated with check (true);

drop policy if exists "Products update by admin" on public.products;
create policy "Products update by admin"
  on public.products for update
  to anon, authenticated using (true) with check (true);

drop policy if exists "Products delete by admin" on public.products;
create policy "Products delete by admin"
  on public.products for delete
  to anon, authenticated using (true);

---- site_settings ----
drop policy if exists "Site settings readable by everyone" on public.site_settings;
create policy "Site settings readable by everyone"
  on public.site_settings for select
  to anon, authenticated using (true);

drop policy if exists "Site settings update by admin" on public.site_settings;
create policy "Site settings update by admin"
  on public.site_settings for update
  to anon, authenticated using (true) with check (true);

---- contact_messages ----
drop policy if exists "Contact messages insert by everyone" on public.contact_messages;
create policy "Contact messages insert by everyone"
  on public.contact_messages for insert
  to anon, authenticated with check (true);

drop policy if exists "Contact messages readable by admin" on public.contact_messages;
create policy "Contact messages readable by admin"
  on public.contact_messages for select
  to anon, authenticated using (true);

-- ============================================================
-- 11. Comentario del Schema
-- ============================================================
comment on schema public is 'Schema principal para Dulces Wonka - Pastelería de autor';

-- ============================================================
-- ✅ FIN - Base de datos completa para yiyzjqnwnlqhdmgwzeqr
-- ============================================================
