-- Meus Serviços + Agenda por login.
--
-- Cada login tem o próprio controle de serviços (valores, NF, pagamento) e ninguém
-- mais enxerga: RLS por owner_id, nem outro diretor. A agenda é a única coisa
-- compartilhada, e só como "ocupado": a tabela agenda_ocupacao guarda (usuário, dia)
-- sem cliente, valor ou local. O diretor (coordenador) lê as ocupações de todos;
-- cada instrutor lê só as próprias.
--
-- O coordenador também pode lançar um treinamento para um instrutor (designacoes):
-- o instrutor vê data, cliente, cidade e modalidade, nunca valores. Instrutor sem
-- login entra só pelo nome em texto (instrutor_nome) e não gera ocupação.

-- ============================================================
-- 1. servicos — controle financeiro pessoal (privado do dono)
-- ============================================================
create table public.servicos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  codigo text,
  tipo text not null check (tipo in ('Treinamento', 'Vistoria')),
  modalidade text not null,
  contratante text not null default 'SCFIRE',
  empresa text not null,
  cidade text,
  -- [{ "data": "2026-12-10", "horas": 4 }]
  dias jsonb not null default '[]'::jsonb,
  valor_hora numeric(10, 2),
  valor numeric(12, 2) not null default 0,
  parceiro text,
  outro_instrutor text,
  participantes integer,
  status text not null default 'Cliente Fechado' check (status in (
    'Cliente Fechado', 'Serviço Agendado', 'Em Execução',
    'Concluído aguardando Faturamento', 'Faturado', 'Pago', 'Cancelado'
  )),
  nf text,
  emissao date,
  pagamento date,
  prazo date,
  concluido_em date,
  obs text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index servicos_owner_idx on public.servicos (owner_id, status);

alter table public.servicos enable row level security;

create policy "Dono lê os próprios serviços" on public.servicos
  for select to authenticated using (owner_id = auth.uid());
create policy "Dono cria os próprios serviços" on public.servicos
  for insert to authenticated with check (owner_id = auth.uid());
create policy "Dono atualiza os próprios serviços" on public.servicos
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Dono exclui os próprios serviços" on public.servicos
  for delete to authenticated using (owner_id = auth.uid());

-- ============================================================
-- 2. designacoes — treinamento lançado pelo coordenador para um instrutor
-- ============================================================
create table public.designacoes (
  id uuid primary key default gen_random_uuid(),
  criado_por uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  instrutor_id uuid references public.profiles(id) on delete set null,
  instrutor_nome text,
  empresa text not null,
  cidade text,
  modalidade text not null,
  horas numeric(5, 1),
  dias date[] not null,
  obs text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint designacoes_instrutor_check check (
    instrutor_id is not null or length(trim(coalesce(instrutor_nome, ''))) > 0
  ),
  constraint designacoes_dias_check check (cardinality(dias) > 0)
);

create index designacoes_instrutor_idx on public.designacoes (instrutor_id);

alter table public.designacoes enable row level security;

create policy "Diretor gerencia designações" on public.designacoes
  for all to authenticated
  using (public.has_role(auth.uid(), 'diretor'))
  with check (public.has_role(auth.uid(), 'diretor'));

create policy "Instrutor lê as próprias designações" on public.designacoes
  for select to authenticated using (instrutor_id = auth.uid());

-- ============================================================
-- 3. agenda_ocupacao — só "ocupado", sem detalhe
-- ============================================================
create table public.agenda_ocupacao (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  data date not null,
  origem text not null check (origem in ('servico', 'designacao', 'bloqueio')),
  ref_id uuid,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create unique index agenda_ocupacao_unica
  on public.agenda_ocupacao (user_id, data, origem, coalesce(ref_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index agenda_ocupacao_data_idx on public.agenda_ocupacao (data);

alter table public.agenda_ocupacao enable row level security;

create policy "Lê a própria ocupação ou, sendo diretor, a de todos" on public.agenda_ocupacao
  for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'diretor'));

-- Cada um marca e desmarca só os próprios bloqueios manuais. As ocupações vindas de
-- serviços e designações são mantidas pelas triggers abaixo (security definer).
create policy "Cria o próprio bloqueio" on public.agenda_ocupacao
  for insert to authenticated
  with check (user_id = auth.uid() and origem = 'bloqueio' and ref_id is null);

create policy "Remove o próprio bloqueio" on public.agenda_ocupacao
  for delete to authenticated
  using (user_id = auth.uid() and origem = 'bloqueio');

-- ============================================================
-- 4. Triggers: mantêm agenda_ocupacao em dia
-- ============================================================
create or replace function public.sync_ocupacao_servico()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from public.agenda_ocupacao where origem = 'servico' and ref_id = old.id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.status <> 'Cancelado' then
    insert into public.agenda_ocupacao (user_id, data, origem, ref_id)
    select distinct new.owner_id, (d ->> 'data')::date, 'servico', new.id
    from jsonb_array_elements(new.dias) as d
    where coalesce(d ->> 'data', '') <> ''
    on conflict do nothing;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger servicos_sync_ocupacao
  after insert or update of dias, status, owner_id or delete on public.servicos
  for each row execute function public.sync_ocupacao_servico();

create or replace function public.sync_ocupacao_designacao()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from public.agenda_ocupacao where origem = 'designacao' and ref_id = old.id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.instrutor_id is not null then
    insert into public.agenda_ocupacao (user_id, data, origem, ref_id)
    select distinct new.instrutor_id, d, 'designacao', new.id
    from unnest(new.dias) as d
    on conflict do nothing;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger designacoes_sync_ocupacao
  after insert or update of dias, instrutor_id or delete on public.designacoes
  for each row execute function public.sync_ocupacao_designacao();

-- updated_at automático em servicos
create or replace function public.touch_servicos_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create trigger servicos_touch_updated_at
  before update on public.servicos
  for each row execute function public.touch_servicos_updated_at();
