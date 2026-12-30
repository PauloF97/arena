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
