-- Erros da aplicação, para o administrador ver no painel. Os iguais juntam-se num só, com um contador,
-- e ficam no máximo 200 (saem os vistos há mais tempo). Não guardam quem foi.
create table if not exists public.jogatana_erros (
  id text primary key,
  n int not null default 1,
  primeiro timestamptz not null default now(),
  ultimo timestamptz not null default now(),
  dados jsonb not null
);
alter table public.jogatana_erros enable row level security;
revoke all on public.jogatana_erros from anon, authenticated;

create or replace function public.jogatana_erro_juntar(p_secret text, p_id text, p_dados jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  insert into public.jogatana_erros (id, dados) values (p_id, p_dados)
  on conflict (id) do update set n = public.jogatana_erros.n + 1, ultimo = now(), dados = excluded.dados;
  delete from public.jogatana_erros where id in (select id from public.jogatana_erros order by ultimo desc offset 200);
end $$;

create or replace function public.jogatana_erros_ler(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  return coalesce((select jsonb_agg(e.dados || jsonb_build_object('n', e.n, 'primeiro', e.primeiro, 'ultimo', e.ultimo) order by e.ultimo desc) from public.jogatana_erros e), '[]'::jsonb);
end $$;

create or replace function public.jogatana_erros_limpar(p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  delete from public.jogatana_erros where true;
end $$;

revoke execute on function public.jogatana_erro_juntar(text, text, jsonb), public.jogatana_erros_ler(text), public.jogatana_erros_limpar(text) from public, authenticated;
grant execute on function public.jogatana_erro_juntar(text, text, jsonb), public.jogatana_erros_ler(text), public.jogatana_erros_limpar(text) to anon, service_role;
