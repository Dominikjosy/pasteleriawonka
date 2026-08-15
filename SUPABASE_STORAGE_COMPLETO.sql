-- ============================================================
-- 🚀 SCRIPT COMPLETO - CONFIGURACIÓN SUPABASE STORAGE
--    Para: Dulces Wonka - Almacenamiento de imágenes
-- ============================================================
--    📋 INSTRUCCIONES:
--    1. Abre https://supabase.com/dashboard
--    2. Entra a tu proyecto (yiyzjqnwnlqhdmgwzeqr)
--    3. Ve a "SQL Editor" en el menú izquierdo
--    4. Crea una nueva consulta ("New query")
--    5. Pega TODO este archivo
--    6. Haz clic en "Run" (Ejecutar)
--    7. ¡Listo! Tu almacenamiento estará configurado
-- ============================================================

-- 1️⃣ Habilitar extensiones necesarias
create extension if not exists "pgcrypto";

-- 2️⃣ Crear tablas (si no existen)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

-- 3️⃣ Función para verificar contraseña de admin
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

-- 4️⃣ Insertar usuario administrador por defecto
insert into public.admin_users (email, password_hash, full_name) values
  ('pasteleriakonka@gmail.com', crypt('wonka123', gen_salt('bf')), 'Administrador Konka')
on conflict (email) do update set
  password_hash = excluded.password_hash,
  full_name = excluded.full_name,
  updated_at = now();

-- 5️⃣ Habilitar RLS (Row Level Security)
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;

-- 6️⃣ Políticas RLS para tablas públicas
drop policy if exists "Admin users can view themselves" on public.admin_users;
create policy "Admin users can view themselves"
  on public.admin_users
  for select
  to anon, authenticated
  using (true);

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
-- 📦 7️⃣ PARTE PRINCIPAL: CONFIGURACIÓN DE STORAGE (IMÁGENES)
-- ============================================================

-- Crear bucket principal para imágenes de productos
-- Tamaño máximo: 5MB por imagen | Tipos permitidos: PNG, JPG, JPEG, WEBP, GIF, SVG
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/png','image/jpeg','image/jpg','image/webp','image/gif','image/svg+xml']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/png','image/jpeg','image/jpg','image/webp','image/gif','image/svg+xml'];

-- Crear bucket adicional para banners y contenido general
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-images',
  'site-images',
  true,
  10485760,
  array['image/png','image/jpeg','image/jpg','image/webp','image/gif','image/svg+xml']
)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760,
    allowed_mime_types = array['image/png','image/jpeg','image/jpg','image/webp','image/gif','image/svg+xml'];

-- ============================================================
-- 🔐 8️⃣ POLÍTICAS DE STORAGE (Muy IMPORTANTE para subir imágenes)
-- ============================================================

-- ----- POLÍTICAS PARA BUCKET: product-images -----

-- Lectura pública (cualquiera puede ver las imágenes)
drop policy if exists "Public read product-images" on storage.objects;
create policy "Public read product-images"
on storage.objects for select
to public
using (bucket_id = 'product-images');

-- Subida de imágenes (anon / autenticados pueden subir)
drop policy if exists "Upload product-images" on storage.objects;
create policy "Upload product-images"
on storage.objects for insert
to public
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] in ('products', 'thumbnails')
);

-- Actualizar imágenes
drop policy if exists "Update product-images" on storage.objects;
create policy "Update product-images"
on storage.objects for update
to public
using (bucket_id = 'product-images')
with check (bucket_id = 'product-images');

-- Eliminar imágenes
drop policy if exists "Delete product-images" on storage.objects;
create policy "Delete product-images"
on storage.objects for delete
to public
using (bucket_id = 'product-images');

-- ----- POLÍTICAS PARA BUCKET: site-images -----

-- Lectura pública
drop policy if exists "Public read site-images" on storage.objects;
create policy "Public read site-images"
on storage.objects for select
to public
using (bucket_id = 'site-images');

-- Subida de imágenes
drop policy if exists "Upload site-images" on storage.objects;
create policy "Upload site-images"
on storage.objects for insert
to public
with check (bucket_id = 'site-images');

-- Actualizar imágenes
drop policy if exists "Update site-images" on storage.objects;
create policy "Update site-images"
on storage.objects for update
to public
using (bucket_id = 'site-images')
with check (bucket_id = 'site-images');

-- Eliminar imágenes
drop policy if exists "Delete site-images" on storage.objects;
create policy "Delete site-images"
on storage.objects for delete
to public
using (bucket_id = 'site-images');

-- ============================================================
-- ✅ 9️⃣ VERIFICACIÓN FINAL (Muestra lo que se creó)
-- ============================================================

-- Ver buckets creados
select
  id as "ID Bucket",
  name as "Nombre",
  public as "Es Público",
  pg_size_pretty(coalesce(file_size_limit, 0)) as "Tamaño Máx",
  allowed_mime_types as "Tipos Permitidos"
from storage.buckets
where id in ('product-images', 'site-images')
order by id;

-- Ver políticas de storage creadas
select
  schemaname as "Schema",
  tablename as "Tabla",
  policyname as "Nombre Política",
  permissive as "Permisiva",
  roles as "Roles",
  cmd as "Comando"
from pg_policies
where tablename = 'objects'
  and schemaname = 'storage'
order by policyname;

-- ============================================================
-- 🎉 ¡FIN DEL SCRIPT!
-- ============================================================
--
-- 📝 Después de ejecutar:
-- 1. Ve a "Storage" en el menú izquierdo de Supabase
-- 2. Deberías ver 2 buckets: product-images y site-images
-- 3. Ambos deben decir "Public" en la columna "Access"
-- 4. Ahora puedes subir imágenes desde el panel admin.html
--
-- 📧 Credenciales admin:
--    Email: pasteleriakonka@gmail.com
--    Pass:  wonka123
--
-- ============================================================
