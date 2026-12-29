-- O site fala com a base só pela função «jogatana», com a chave de serviço. O acesso antigo,
-- com a chave pública e um segredo (do tempo do Render), fica fechado.
-- Correr outra vez depois de qualquer outro ficheiro desta pasta, porque alguns voltam a dar acesso.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'jogatana\_%'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
