-- Procura uma conta pelo código de amigo (os primeiros 8 caracteres do identificador).
create or replace function public.jogatana_por_codigo(p_secret text, p_codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  if p_codigo !~ '^[0-9A-F]{8}$' then return null; end if;
  return (select to_jsonb(c.*) from public.jogatana_contas c where c.id >= (lower(p_codigo) || '-0000-0000-0000-000000000000')::uuid and c.id <= (lower(p_codigo) || '-ffff-ffff-ffff-ffffffffffff')::uuid limit 1);
end $$;
revoke all on function public.jogatana_por_codigo(text, text) from public, authenticated;
grant execute on function public.jogatana_por_codigo(text, text) to anon, service_role;
