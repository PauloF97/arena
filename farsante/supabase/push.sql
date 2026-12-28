-- Chaves das notificações (VAPID). A primeira chamada com chaves novas guarda-as; as seguintes
-- devolvem sempre as mesmas. Só o servidor lhes chega.
create or replace function public.jogatana_chave_push(p_secret text, p_nova jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  if p_nova is not null then
    insert into public.jogatana_config (chave, valor) values ('push', p_nova) on conflict (chave) do nothing;
  end if;
  return (select valor from public.jogatana_config where chave = 'push');
end $$;
revoke execute on function public.jogatana_chave_push(text, jsonb) from public, authenticated;
grant execute on function public.jogatana_chave_push(text, jsonb) to anon, service_role;
