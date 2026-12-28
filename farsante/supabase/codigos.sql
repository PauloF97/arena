-- Códigos de desbloqueio que vão com os produtos físicos. Cada um só se usa uma vez.
-- «usado_em» é que diz se já foi gasto: apagar a conta limpa «usado_por» mas o código continua gasto.
create table if not exists public.jogatana_codigos (
  codigo text primary key,
  item text not null,
  criado timestamptz not null default now(),
  usado_por uuid,
  usado_em timestamptz
);
alter table public.jogatana_codigos enable row level security;
revoke all on public.jogatana_codigos from anon, authenticated;

create or replace function public.jogatana_codigos_criar(p_secret text, p_lista jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  insert into public.jogatana_codigos (codigo, item) select x->>'codigo', x->>'item' from jsonb_array_elements(p_lista) x on conflict do nothing;
end $$;

create or replace function public.jogatana_codigo_ler(p_secret text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  return (select jsonb_build_object('item', c.item, 'usado', c.usado_em is not null) from public.jogatana_codigos c where c.codigo = p_codigo);
end $$;

-- gasta o código de uma vez só: dois pedidos ao mesmo tempo não o usam duas vezes
create or replace function public.jogatana_codigo_usar(p_secret text, p_codigo text, p_conta uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  perform public.jogatana_ok(p_secret);
  update public.jogatana_codigos set usado_em = now(), usado_por = p_conta where codigo = p_codigo and usado_em is null returning item into v;
  return v;
end $$;

create or replace function public.jogatana_codigos_listar(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  return coalesce((select jsonb_agg(jsonb_build_object('codigo', x.codigo, 'item', x.item, 'criado', x.criado, 'usado', x.usado_em is not null) order by x.criado desc, x.codigo)
    from (select * from public.jogatana_codigos order by criado desc limit 500) x), '[]'::jsonb);
end $$;

create or replace function public.jogatana_codigo_apagar(p_secret text, p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  delete from public.jogatana_codigos where codigo = p_codigo and usado_em is null;
end $$;

revoke execute on function public.jogatana_codigos_criar(text, jsonb), public.jogatana_codigo_ler(text, text), public.jogatana_codigo_usar(text, text, uuid), public.jogatana_codigos_listar(text), public.jogatana_codigo_apagar(text, text) from public, authenticated;
grant execute on function public.jogatana_codigos_criar(text, jsonb), public.jogatana_codigo_ler(text, text), public.jogatana_codigo_usar(text, text, uuid), public.jogatana_codigos_listar(text), public.jogatana_codigo_apagar(text, text) to anon, service_role;
