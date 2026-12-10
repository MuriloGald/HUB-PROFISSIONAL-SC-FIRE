-- Fechar a agenda com motivo (compromisso pessoal, vistoria SAVE, vistoria de conformidade).
--
-- O "ocupado" continua em agenda_ocupacao (origem = 'bloqueio'), que o diretor lê de todos.
-- O motivo e a nota ficam numa tabela à parte, legível só pelo dono do bloqueio: o
-- coordenador sabe que a pessoa está indisponível, nunca por quê.
create table public.agenda_bloqueios_detalhe (
  ocupacao_id uuid primary key references public.agenda_ocupacao(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  motivo text not null check (motivo in ('compromisso_pessoal', 'vistoria_save', 'vistoria_conformidade', 'outro')),
  nota text
);

alter table public.agenda_bloqueios_detalhe enable row level security;

create policy "Dono lê o detalhe do próprio bloqueio" on public.agenda_bloqueios_detalhe
  for select to authenticated using (user_id = auth.uid());

create policy "Dono grava o detalhe do próprio bloqueio" on public.agenda_bloqueios_detalhe
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.agenda_ocupacao o
      where o.id = ocupacao_id and o.user_id = auth.uid() and o.origem = 'bloqueio'
    )
  );

create policy "Dono atualiza o detalhe do próprio bloqueio" on public.agenda_bloqueios_detalhe
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Dono remove o detalhe do próprio bloqueio" on public.agenda_bloqueios_detalhe
  for delete to authenticated using (user_id = auth.uid());
