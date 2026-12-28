-- Quantas contas estão com a aplicação aberta e a quem se podem mandar notificações.
create or replace function public.jogatana_online(p_secret text) returns integer language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  return (select count(*) from public.jogatana_contas where coalesce((dados->>'online')::bigint, 0) > (extract(epoch from now()) * 1000)::bigint - 150000);
end $$;
create or replace function public.jogatana_com_push(p_secret text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  return coalesce((select jsonb_agg(id) from public.jogatana_contas where jsonb_typeof(dados->'push') = 'array' and jsonb_array_length(dados->'push') > 0), '[]'::jsonb);
end $$;
revoke execute on function public.jogatana_online(text), public.jogatana_com_push(text) from public;
grant execute on function public.jogatana_online(text), public.jogatana_com_push(text) to anon, service_role;
