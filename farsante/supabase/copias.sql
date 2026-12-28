-- Cópias de segurança da Jogatana dentro da base de dados (uma por dia, ficam as últimas 14)
-- e uma chamada diária à função, para o projeto grátis não ser posto em pausa por falta de uso.
-- Protege contra erros e apagões por engano. Contra a perda do projeto inteiro só protege a cópia
-- que o administrador descarrega no painel.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.jogatana_copias (dia date primary key, quando timestamptz not null default now(), dados jsonb not null);
alter table public.jogatana_copias enable row level security;
revoke all on public.jogatana_copias from anon, authenticated;

create or replace function public.jogatana_copiar() returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.jogatana_copias (dia, dados) values ((now() at time zone 'utc')::date, jsonb_build_object(
    'contas', coalesce((select jsonb_agg(to_jsonb(c.*)) from public.jogatana_contas c), '[]'::jsonb),
    'config', coalesce((select jsonb_object_agg(chave, valor) from public.jogatana_config), '{}'::jsonb),
    'mercado', (select to_jsonb(m.*) from public.jogatana_mercado m where id = 1),
    'codigos', coalesce((select jsonb_agg(to_jsonb(k.*)) from public.jogatana_codigos k), '[]'::jsonb)))
  on conflict (dia) do update set dados = excluded.dados, quando = now();
  delete from public.jogatana_copias where dia < (now() at time zone 'utc')::date - 13;
end $$;
revoke execute on function public.jogatana_copiar() from public, anon, authenticated;

-- usada pelo botão «Descarregar cópia de segurança» (sem palavras-passe nem sessões)
create or replace function public.jogatana_exportar(p_secret text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.jogatana_ok(p_secret);
  return jsonb_build_object(
    'contas', coalesce((select jsonb_agg(to_jsonb(c.*) - 'pass' - 'sessoes') from public.jogatana_contas c), '[]'::jsonb),
    'config', coalesce((select valor from public.jogatana_config where chave = 'app'), '{}'::jsonb),
    'mercado', (select valor from public.jogatana_mercado where id = 1));
end $$;

select cron.schedule('jogatana-copia', '17 4 * * *', 'select public.jogatana_copiar()');
select cron.schedule('jogatana-acordado', '41 11 * * *', $$
  select net.http_post(url := 'https://butumvharhbfdudtfwkv.supabase.co/functions/v1/jogatana/config',
    body := '{}'::jsonb, headers := '{"content-type":"application/json"}'::jsonb)
$$);
