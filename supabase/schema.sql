-- ════════════════════════════════════════════════════════════════════════════
--  Vitrine da loja — banco de dados do Supabase
--  Cole TUDO no Supabase → SQL Editor → Run.
--  Pode ser executado de novo depois (não apaga dados).
--  Todas as tabelas e funções começam com "loja_", então não mexem em nada que
--  já exista no seu projeto Supabase.
-- ════════════════════════════════════════════════════════════════════════════

-- ── Quem é administrador ────────────────────────────────────────────────────
-- Admin = usuário com app_metadata.role = 'admin' (veja o passo 4 do README).
create or replace function public.loja_is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

-- ── Categorias ──────────────────────────────────────────────────────────────
create table if not exists public.loja_categories (
  slug          text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null,
  description   text not null default '',
  image         jsonb,
  subcategories text[] not null default '{}',
  hidden        boolean not null default false,
  "position"    integer not null default 0,
  share_image   text,
  updated_at    timestamptz not null default now(),
  updated_by    text
);

-- ── Produtos ────────────────────────────────────────────────────────────────
create table if not exists public.loja_products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null,
  category         text references public.loja_categories (slug) on update cascade on delete set null,
  subcategory      text not null default '',
  price            numeric(10, 2) not null default 0 check (price >= 0),
  sale_price       numeric(10, 2) check (sale_price is null or sale_price >= 0),
  short            text not null default '',
  description      text not null default '',
  description_html text not null default '',
  how_to_use       text not null default '',
  how_to_use_html  text not null default '',
  ingredients      text not null default '',
  ingredients_html text not null default '',
  images           jsonb not null default '[]',
  variants         jsonb not null default '[]',
  stock            text not null default 'available' check (stock in ('available', 'soldout')),
  is_new           boolean not null default false,
  featured         boolean not null default false,
  hidden           boolean not null default false,
  "position"        integer not null default 0,
  sku              text not null default '',
  seo_title        text not null default '',
  seo_description  text not null default '',
  share_image      text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  updated_by       text
);
create index if not exists loja_products_position_idx on public.loja_products ("position");
create index if not exists loja_products_category_idx on public.loja_products (category);

-- ── Textos e configurações (loja, página inicial, sobre, contato) ─────────────
create table if not exists public.loja_settings (
  key        text primary key check (key in ('loja', 'home', 'sobre', 'contato')),
  value      jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);

-- ── Data e autor da última alteração (aparece no Painel inicial) ──────────────
create or replace function public.loja_touch_row()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.jwt() ->> 'email', new.updated_by);
  return new;
end;
$$;

drop trigger if exists loja_categories_touch on public.loja_categories;
create trigger loja_categories_touch before insert or update on public.loja_categories
  for each row execute function public.loja_touch_row();
drop trigger if exists loja_products_touch on public.loja_products;
create trigger loja_products_touch before insert or update on public.loja_products
  for each row execute function public.loja_touch_row();
drop trigger if exists loja_settings_touch on public.loja_settings;
create trigger loja_settings_touch before insert or update on public.loja_settings
  for each row execute function public.loja_touch_row();

-- ── Segurança (RLS): o site lê, só o admin escreve ───────────────────────────
alter table public.loja_categories enable row level security;
alter table public.loja_products enable row level security;
alter table public.loja_settings enable row level security;

drop policy if exists "loja categorias: leitura publica" on public.loja_categories;
create policy "loja categorias: leitura publica" on public.loja_categories for select using (true);
drop policy if exists "loja categorias: admin escreve" on public.loja_categories;
create policy "loja categorias: admin escreve" on public.loja_categories for all to authenticated
  using (public.loja_is_admin()) with check (public.loja_is_admin());

drop policy if exists "loja produtos: leitura publica dos visiveis" on public.loja_products;
create policy "loja produtos: leitura publica dos visiveis" on public.loja_products for select
  using (not hidden or public.loja_is_admin());
drop policy if exists "loja produtos: admin escreve" on public.loja_products;
create policy "loja produtos: admin escreve" on public.loja_products for all to authenticated
  using (public.loja_is_admin()) with check (public.loja_is_admin());

drop policy if exists "loja textos: leitura publica" on public.loja_settings;
create policy "loja textos: leitura publica" on public.loja_settings for select using (true);
drop policy if exists "loja textos: admin escreve" on public.loja_settings;
create policy "loja textos: admin escreve" on public.loja_settings for all to authenticated
  using (public.loja_is_admin()) with check (public.loja_is_admin());

grant select on public.loja_categories, public.loja_products, public.loja_settings to anon, authenticated;
grant insert, update, delete on public.loja_categories, public.loja_products, public.loja_settings to authenticated;

-- ── Fotos (Supabase Storage) ─────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('loja-fotos', 'loja-fotos', true, 20971520)
on conflict (id) do update set public = true, file_size_limit = 20971520;

drop policy if exists "loja-fotos: leitura publica" on storage.objects;
create policy "loja-fotos: leitura publica" on storage.objects for select
  using (bucket_id = 'loja-fotos');
drop policy if exists "loja-fotos: admin envia" on storage.objects;
create policy "loja-fotos: admin envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'loja-fotos' and public.loja_is_admin());
drop policy if exists "loja-fotos: admin altera" on storage.objects;
create policy "loja-fotos: admin altera" on storage.objects for update to authenticated
  using (bucket_id = 'loja-fotos' and public.loja_is_admin());
drop policy if exists "loja-fotos: admin exclui" on storage.objects;
create policy "loja-fotos: admin exclui" on storage.objects for delete to authenticated
  using (bucket_id = 'loja-fotos' and public.loja_is_admin());
