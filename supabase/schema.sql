-- ════════════════════════════════════════════════════════════════════════════
--  Vitrine da loja — banco de dados do Supabase
--  Cole TUDO no Supabase → SQL Editor → Run.
--  Pode ser executado de novo depois (não apaga dados).
-- ════════════════════════════════════════════════════════════════════════════

-- ── Quem é administrador ────────────────────────────────────────────────────
-- Admin = usuário com app_metadata.role = 'admin' (veja o passo 4 do README).
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

-- ── Categorias ──────────────────────────────────────────────────────────────
create table if not exists public.categories (
  slug          text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null,
  description   text not null default '',
  image         jsonb,
  subcategories text[] not null default '{}',
  hidden        boolean not null default false,
  position      integer not null default 0,
  share_image   text,
  updated_at    timestamptz not null default now(),
  updated_by    text
);

-- ── Produtos ────────────────────────────────────────────────────────────────
create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null,
  category         text references public.categories (slug) on update cascade on delete set null,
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
  position         integer not null default 0,
  sku              text not null default '',
  seo_title        text not null default '',
  seo_description  text not null default '',
  share_image      text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  updated_by       text
);
create index if not exists products_position_idx on public.products (position);
create index if not exists products_category_idx on public.products (category);

-- ── Textos e configurações (loja, página inicial, sobre, contato) ─────────────
create table if not exists public.settings (
  key        text primary key check (key in ('loja', 'home', 'sobre', 'contato')),
  value      jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);

-- ── Data e autor da última alteração (aparece no Painel inicial) ──────────────
create or replace function public.touch_row()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.jwt() ->> 'email', new.updated_by);
  return new;
end;
$$;

drop trigger if exists categories_touch on public.categories;
create trigger categories_touch before insert or update on public.categories
  for each row execute function public.touch_row();
drop trigger if exists products_touch on public.products;
create trigger products_touch before insert or update on public.products
  for each row execute function public.touch_row();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before insert or update on public.settings
  for each row execute function public.touch_row();

-- ── Segurança (RLS): o site lê, só o admin escreve ───────────────────────────
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.settings enable row level security;

drop policy if exists "categorias: leitura publica" on public.categories;
create policy "categorias: leitura publica" on public.categories for select using (true);
drop policy if exists "categorias: admin escreve" on public.categories;
create policy "categorias: admin escreve" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "produtos: leitura publica dos visiveis" on public.products;
create policy "produtos: leitura publica dos visiveis" on public.products for select
  using (not hidden or public.is_admin());
drop policy if exists "produtos: admin escreve" on public.products;
create policy "produtos: admin escreve" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "textos: leitura publica" on public.settings;
create policy "textos: leitura publica" on public.settings for select using (true);
drop policy if exists "textos: admin escreve" on public.settings;
create policy "textos: admin escreve" on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.categories, public.products, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.settings to authenticated;

-- ── Fotos (Supabase Storage) ─────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('fotos', 'fotos', true, 20971520)
on conflict (id) do update set public = true, file_size_limit = 20971520;

drop policy if exists "fotos: leitura publica" on storage.objects;
create policy "fotos: leitura publica" on storage.objects for select
  using (bucket_id = 'fotos');
drop policy if exists "fotos: admin envia" on storage.objects;
create policy "fotos: admin envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.is_admin());
drop policy if exists "fotos: admin altera" on storage.objects;
create policy "fotos: admin altera" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.is_admin());
drop policy if exists "fotos: admin exclui" on storage.objects;
create policy "fotos: admin exclui" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.is_admin());
