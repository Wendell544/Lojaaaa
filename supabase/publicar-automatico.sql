-- ════════════════════════════════════════════════════════════════════════════
--  OPCIONAL — Republicar o site sozinho a cada alteração no painel
--
--  O site já mostra os dados novos para quem abre a página. Este gatilho também
--  atualiza o HTML pré-gerado (Google, prévia de links no WhatsApp) em ~1 minuto.
--  Sem ele, essa parte é atualizada a cada 6 horas.
--
--  1. No GitHub: Settings (do seu perfil) → Developer settings → Personal access tokens
--     → Fine-grained tokens → Generate new token
--     · Repository access: Only select repositories → o repositório da loja
--     · Permissions → Repository permissions → Actions: Read and write
--  2. Troque abaixo SEU-TOKEN, SEU-USUARIO e SEU-REPOSITORIO e cole tudo no SQL Editor → Run.
-- ════════════════════════════════════════════════════════════════════════════

create extension if not exists pg_net with schema extensions;

-- Guarda o token com segurança no Vault do Supabase (rodar de novo atualiza o token)
do $$
declare
  existing uuid;
begin
  select id into existing from vault.secrets where name = 'github_token';
  if existing is null then
    perform vault.create_secret('SEU-TOKEN', 'github_token');
  else
    perform vault.update_secret(existing, 'SEU-TOKEN');
  end if;
end;
$$;

create or replace function public.loja_republicar_site()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  token text;
begin
  select decrypted_secret into token from vault.decrypted_secrets where name = 'github_token' limit 1;
  if token is null or token = 'SEU-TOKEN' then
    return null;
  end if;
  perform net.http_post(
    url := 'https://api.github.com/repos/SEU-USUARIO/SEU-REPOSITORIO/actions/workflows/deploy.yml/dispatches',
    body := jsonb_build_object('ref', 'main'),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || token,
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'loja-supabase',
      'Content-Type', 'application/json'
    )
  );
  return null;
end;
$$;

drop trigger if exists loja_republicar_produtos on public.loja_products;
create trigger loja_republicar_produtos after insert or update or delete on public.loja_products
  for each statement execute function public.loja_republicar_site();
drop trigger if exists loja_republicar_categorias on public.loja_categories;
create trigger loja_republicar_categorias after insert or update or delete on public.loja_categories
  for each statement execute function public.loja_republicar_site();
drop trigger if exists loja_republicar_textos on public.loja_settings;
create trigger loja_republicar_textos after insert or update or delete on public.loja_settings
  for each statement execute function public.loja_republicar_site();
