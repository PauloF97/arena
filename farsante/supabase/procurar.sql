-- Procura de amigos pelo nome (sem maiúsculas nem acentos). Só a função «jogatana» a pode usar (segredo).
create or replace function public.jogatana_procurar(p_secret text, p_q text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare q text := lower(coalesce(p_q, ''));
begin
  perform public.jogatana_ok(p_secret);
  if length(q) < 3 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(to_jsonb(x)) from (
    select c.id, c.nome, c.avatar, c.dados
    from public.jogatana_contas c
    where position(q in translate(lower(c.nome), 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn')) > 0
      and coalesce(c.dados->>'bloqueado', 'false') <> 'true' and c.dados->'ativar' is null
      and coalesce(c.dados#>>'{priv,pesquisa}', '') <> 'false'
    order by c.nome
    limit 200) x), '[]'::jsonb);
end $$;
revoke all on function public.jogatana_procurar(text, text) from public, authenticated;
grant execute on function public.jogatana_procurar(text, text) to anon, service_role;
