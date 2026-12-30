-- Carrinha Cheia: classificação mundial ou de um país. Só a função «jogatana» a pode chamar.
create or replace function public.jogatana_carrinha_ranking(p_secret text, p_pais text, p_id uuid) returns jsonb language sql security definer set search_path = '' as $$
  with r as (
    select c.id, c.nome, c.avatar, coalesce(c.dados->'eq', '{}'::jsonb) as eq, c.dados->>'pais' as pais, coalesce(c.dados->'bloqueios', '[]'::jsonb) as bloqueios,
           (c.dados#>>'{rank,n}')::int as n, (c.dados#>>'{rank,e}')::int as e
    from public.jogatana_contas c
    where c.dados ? 'rank'
      and coalesce(c.dados->>'bloqueado', 'false') <> 'true' and c.dados->'ativar' is null
      and coalesce(c.dados->>'semRank', 'false') <> 'true' and coalesce(c.dados->>'rankFora', 'false') <> 'true'
      and (p_pais is null or c.dados->>'pais' = p_pais)
  ), o as (select r.*, row_number() over (order by n desc, e desc, id) as lugar from r)
  select jsonb_build_object(
    'total', (select count(*) from o),
    'posicao', (select lugar from o where id = p_id),
    'lista', coalesce((select jsonb_agg(to_jsonb(o) - 'lugar' order by lugar) from o where lugar <= 80), '[]'::jsonb))
$$;
revoke all on function public.jogatana_carrinha_ranking(text, text, uuid) from public, anon, authenticated;
grant execute on function public.jogatana_carrinha_ranking(text, text, uuid) to service_role;

-- classificação da semana (a semana começa à segunda; o número vem da função)
create or replace function public.jogatana_carrinha_semana(p_secret text, p_semana int, p_id uuid) returns jsonb language sql security definer set search_path = '' as $$
  with r as (
    select c.id, c.nome, c.avatar, coalesce(c.dados->'eq', '{}'::jsonb) as eq, c.dados->>'pais' as pais, coalesce(c.dados->'bloqueios', '[]'::jsonb) as bloqueios,
           (c.dados#>>'{semana,p}')::int as n, (c.dados#>>'{rank,e}')::int as e
    from public.jogatana_contas c
    where (c.dados#>>'{semana,s}')::int = p_semana and (c.dados#>>'{semana,p}')::int > 0
      and coalesce(c.dados->>'bloqueado', 'false') <> 'true' and c.dados->'ativar' is null
      and coalesce(c.dados->>'semRank', 'false') <> 'true' and coalesce(c.dados->>'rankFora', 'false') <> 'true'
  ), o as (select r.*, row_number() over (order by n desc, e desc, id) as lugar from r)
  select jsonb_build_object(
    'total', (select count(*) from o),
    'posicao', (select lugar from o where id = p_id),
    'lista', coalesce((select jsonb_agg(to_jsonb(o) - 'lugar' order by lugar) from o where lugar <= 80), '[]'::jsonb))
$$;
revoke all on function public.jogatana_carrinha_semana(text, int, uuid) from public, anon, authenticated;
grant execute on function public.jogatana_carrinha_semana(text, int, uuid) to service_role;

-- para o painel: em que nível estão os jogadores e onde encravam (só contas, sem nomes)
create or replace function public.jogatana_carrinha_funil(p_secret text) returns jsonb language sql security definer set search_path = '' as $$
  with j as (select c.dados from public.jogatana_contas c where c.dados ? 'carrinha')
  select jsonb_build_object(
    'max', coalesce((select jsonb_agg(x) from (select (dados#>>'{carrinha,max}')::int as n, count(*) as t,
             count(*) filter (where coalesce(dados->>'visto', '') < to_char(now() - interval '7 days', 'YYYY-MM-DD')) as p from j group by 1) x), '[]'::jsonb),
    'falhas', coalesce((select jsonb_object_agg(k, s) from (select f.key as k, sum(f.value::int) as s from j, jsonb_each_text(coalesce(j.dados#>'{carrinha,falhas}', '{}'::jsonb)) f group by 1) y), '{}'::jsonb))
$$;
revoke all on function public.jogatana_carrinha_funil(text) from public, anon, authenticated;
grant execute on function public.jogatana_carrinha_funil(text) to service_role;
