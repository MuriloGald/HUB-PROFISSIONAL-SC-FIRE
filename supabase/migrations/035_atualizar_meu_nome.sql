-- Permite que cada usuário logado altere o PRÓPRIO nome (tela "Meu perfil").
-- A tabela profiles só aceita UPDATE do diretor; em vez de abrir uma policy de
-- UPDATE para o próprio usuário (que também deixaria mudar o "role"), esta
-- função altera só a coluna full_name da linha de auth.uid().
create or replace function public.atualizar_meu_nome(novo_nome text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  nome_limpo text := nullif(btrim(regexp_replace(coalesce(novo_nome, ''), '\s+', ' ', 'g')), '');
begin
  if auth.uid() is null then
    raise exception 'Não autenticado';
  end if;
  if nome_limpo is null or char_length(nome_limpo) < 3 then
    raise exception 'Informe seu nome completo';
  end if;
  if char_length(nome_limpo) > 120 then
    raise exception 'Nome muito longo';
  end if;

  update public.profiles
     set full_name = nome_limpo,
         updated_at = now()
   where id = auth.uid();
end;
$$;

revoke all on function public.atualizar_meu_nome(text) from public, anon;
grant execute on function public.atualizar_meu_nome(text) to authenticated;
