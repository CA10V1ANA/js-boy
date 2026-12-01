create schema jsboy;

revoke all on schema jsboy from public, anon, authenticated, service_role;
alter default privileges in schema jsboy revoke all on tables from public, anon, authenticated, service_role;

create table jsboy.proprietarios (
  usuario_id uuid primary key references auth.users (id) on delete cascade
);

create table jsboy.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 140),
  telefone text not null unique check (telefone ~ '^[0-9]{10,11}$'),
  ativo boolean not null default true
);

create table jsboy.entregadores (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(btrim(nome)) between 1 and 140),
  ativo boolean not null default true
);

create sequence jsboy.entrega_codigo_seq;

create table jsboy.entregas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('JSB-' || nextval('jsboy.entrega_codigo_seq')::text),
  solicitacao_id uuid not null unique,
  solicitacao_hash bytea not null,
  cliente_id uuid not null references jsboy.clientes (id),
  coleta text not null check (char_length(coleta) between 1 and 240),
  destino text not null check (char_length(destino) between 1 and 240),
  destinatario text not null check (char_length(destinatario) between 1 and 140),
  telefone_destinatario text not null check (telefone_destinatario ~ '^[0-9]{10,11}$'),
  mercadoria text not null check (char_length(mercadoria) between 1 and 500),
  entregador_id uuid references jsboy.entregadores (id),
  status text not null,
  valor numeric(9, 2) not null check (valor between 0 and 9999999.99),
  criada_em timestamptz not null default now(),
  constraint entrega_status_designacao check (
    (status = 'AGUARDANDO_ENTREGADOR' and entregador_id is null) or
    (status = 'ENTREGADOR_DESIGNADO' and entregador_id is not null)
  )
);

alter sequence jsboy.entrega_codigo_seq owned by jsboy.entregas.codigo;

create index entregas_status_criada_em_idx on jsboy.entregas (status, criada_em desc, id);
create index entregas_cliente_id_idx on jsboy.entregas (cliente_id);
create index entregas_entregador_id_idx on jsboy.entregas (entregador_id);

create table jsboy.historico_entregas (
  id bigint generated always as identity primary key,
  entrega_id uuid not null references jsboy.entregas (id),
  usuario_id uuid references auth.users (id) on delete set null,
  status_anterior text,
  status_novo text not null,
  entregador_novo_id uuid references jsboy.entregadores (id),
  ocorrido_em timestamptz not null default now()
);

create index historico_entregas_entrega_id_idx on jsboy.historico_entregas (entrega_id);

alter table jsboy.proprietarios enable row level security;
alter table jsboy.clientes enable row level security;
alter table jsboy.entregadores enable row level security;
alter table jsboy.entregas enable row level security;
alter table jsboy.historico_entregas enable row level security;

create view jsboy.entregas_painel with (security_invoker = true) as
  select e.id, e.codigo, c.nome as cliente_nome, e.coleta, e.destino,
    m.nome as entregador_nome, e.status, e.valor, e.criada_em
  from jsboy.entregas e
  join jsboy.clientes c on c.id = e.cliente_id
  left join jsboy.entregadores m on m.id = e.entregador_id;

create function jsboy.exigir_proprietario() returns uuid
language plpgsql stable set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null or not exists (
    select 1 from jsboy.proprietarios where usuario_id = v_usuario
  ) then
    raise exception 'Esta conta não tem acesso ao painel.' using errcode = '42501';
  end if;
  return v_usuario;
end;
$$;

create function jsboy.telefone_br(p_telefone text) returns text
language sql immutable strict set search_path = ''
as $$
  select case
    when p_telefone !~ '^[[:space:]]*[+]?[0-9().[:space:]-]+$' then null
    when digitos ~ '^55[0-9]{10,11}$' then substr(digitos, 3)
    when p_telefone ~ '^[[:space:]]*[+]' then null
    when digitos ~ '^[0-9]{10,11}$' then digitos
  end
  from (select regexp_replace(p_telefone, '[^0-9]', '', 'g') as digitos) entrada;
$$;

create function jsboy.painel_proprietario() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform jsboy.exigir_proprietario();
  return jsonb_build_object(
    'entregadores', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome) order by m.nome, m.id)
      from jsboy.entregadores m where m.ativo
    ), '[]'::jsonb),
    'entregas', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.criada_em desc, e.id)
      from (
        select * from jsboy.entregas_painel where status = 'AGUARDANDO_ENTREGADOR'
        union all
        (
          select * from jsboy.entregas_painel where status = 'ENTREGADOR_DESIGNADO'
          order by criada_em desc, id limit 20
        )
      ) e
    ), '[]'::jsonb)
  );
end;
$$;

create function jsboy.buscar_clientes_proprietario(p_busca text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_busca text := btrim(regexp_replace(coalesce(p_busca, ''), '[[:space:]]+', ' ', 'g'));
  v_telefone text;
begin
  perform jsboy.exigir_proprietario();
  if v_busca = '' then
    return '[]'::jsonb;
  end if;
  if char_length(v_busca) > 140 then
    raise exception 'A busca deve ter até 140 caracteres.' using errcode = '22023';
  end if;

  if v_busca ~ '^[+0-9().[:space:]-]+$' then
    v_telefone := coalesce(
      jsboy.telefone_br(v_busca),
      nullif(regexp_replace(v_busca, '[^0-9]', '', 'g'), '')
    );
  end if;

  return coalesce((
    select jsonb_agg(to_jsonb(c) order by c.nome, c.id)
    from (
      select id, nome, telefone
      from jsboy.clientes
      where ativo and (
        strpos(lower(nome), lower(v_busca)) > 0 or
        strpos(telefone, v_telefone) > 0
      )
      order by nome, id
      limit 25
    ) c
  ), '[]'::jsonb);
end;
$$;

create function jsboy.cadastrar_cliente_proprietario(p_nome text, p_telefone text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '[[:space:]]+', ' ', 'g'));
  v_telefone text := jsboy.telefone_br(p_telefone);
  v_cliente jsboy.clientes;
begin
  perform jsboy.exigir_proprietario();
  if char_length(v_nome) not between 1 and 140 then
    raise exception 'Informe um nome com até 140 caracteres.' using errcode = '22023';
  end if;
  if v_telefone is null then
    raise exception 'Informe um telefone com DDD e 10 ou 11 dígitos.' using errcode = '22023';
  end if;

  insert into jsboy.clientes (nome, telefone) values (v_nome, v_telefone)
  on conflict (telefone) do nothing
  returning * into v_cliente;

  if not found then
    select * into v_cliente from jsboy.clientes where telefone = v_telefone for share;
    if v_cliente.ativo is distinct from true or lower(v_cliente.nome) <> lower(v_nome) then
      raise exception 'Já existe um cadastro com esse telefone.' using errcode = '23505';
    end if;
  end if;

  return jsonb_build_object('id', v_cliente.id, 'nome', v_cliente.nome, 'telefone', v_cliente.telefone);
end;
$$;

create function jsboy.criar_entrega_proprietario(
  p_solicitacao_id uuid, p_cliente_id uuid, p_coleta text, p_destino text,
  p_destinatario text, p_telefone_destinatario text, p_mercadoria text,
  p_valor numeric, p_entregador_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_usuario uuid := jsboy.exigir_proprietario();
  v_coleta text := btrim(regexp_replace(coalesce(p_coleta, ''), '[[:space:]]+', ' ', 'g'));
  v_destino text := btrim(regexp_replace(coalesce(p_destino, ''), '[[:space:]]+', ' ', 'g'));
  v_destinatario text := btrim(regexp_replace(coalesce(p_destinatario, ''), '[[:space:]]+', ' ', 'g'));
  v_telefone text := jsboy.telefone_br(p_telefone_destinatario);
  v_mercadoria text := btrim(regexp_replace(coalesce(p_mercadoria, ''), '[[:space:]]+', ' ', 'g'));
  v_valor numeric(9, 2);
  v_hash bytea;
  v_entrega jsboy.entregas;
begin
  if p_solicitacao_id is null or p_cliente_id is null then
    raise exception 'Selecione o cliente e tente salvar a entrega novamente.' using errcode = '22023';
  end if;
  if char_length(v_coleta) not between 1 and 240 or char_length(v_destino) not between 1 and 240 then
    raise exception 'Informe os endereços de coleta e destino com até 240 caracteres.' using errcode = '22023';
  end if;
  if char_length(v_destinatario) not between 1 and 140 or v_telefone is null then
    raise exception 'Informe o nome e o telefone com DDD do destinatário.' using errcode = '22023';
  end if;
  if char_length(v_mercadoria) not between 1 and 500 then
    raise exception 'Descreva a mercadoria em até 500 caracteres.' using errcode = '22023';
  end if;
  if p_valor is null or p_valor not between 0 and 9999999.99 or trunc(p_valor, 2) <> p_valor then
    raise exception 'Informe um preço válido com até duas casas decimais.' using errcode = '22023';
  end if;

  v_valor := p_valor;
  v_hash := sha256(convert_to(jsonb_build_array(
    p_cliente_id, v_coleta, v_destino, v_destinatario, v_telefone, v_mercadoria, v_valor, p_entregador_id
  )::text, 'UTF8'));

  -- Serializa novas tentativas antes de consultar os dados do pedido original.
  perform pg_advisory_xact_lock(hashtextextended(p_solicitacao_id::text, 1741));
  select * into v_entrega from jsboy.entregas where solicitacao_id = p_solicitacao_id;

  if found then
    if v_entrega.solicitacao_hash <> v_hash then
      raise exception 'Esta solicitação já foi usada para dados diferentes.' using errcode = '23505';
    end if;
  else
    perform 1 from jsboy.clientes where id = p_cliente_id and ativo for share;
    if not found then
      raise exception 'Selecione um cliente ativo.' using errcode = '22023';
    end if;

    if p_entregador_id is not null then
      perform 1 from jsboy.entregadores where id = p_entregador_id and ativo for share;
      if not found then
        raise exception 'Selecione um entregador ativo.' using errcode = '22023';
      end if;
    end if;

    insert into jsboy.entregas (
      solicitacao_id, solicitacao_hash, cliente_id, coleta, destino, destinatario,
      telefone_destinatario, mercadoria, entregador_id, status, valor
    ) values (
      p_solicitacao_id, v_hash, p_cliente_id, v_coleta, v_destino, v_destinatario,
      v_telefone, v_mercadoria, p_entregador_id,
      case when p_entregador_id is null then 'AGUARDANDO_ENTREGADOR' else 'ENTREGADOR_DESIGNADO' end,
      v_valor
    ) returning * into v_entrega;

    insert into jsboy.historico_entregas (entrega_id, usuario_id, status_novo, entregador_novo_id)
    values (v_entrega.id, v_usuario, v_entrega.status, p_entregador_id);
  end if;

  return (select to_jsonb(e) from jsboy.entregas_painel e where e.id = v_entrega.id);
end;
$$;

create function jsboy.designar_entrega_proprietario(p_entrega_id uuid, p_entregador_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_usuario uuid := jsboy.exigir_proprietario();
  v_entrega jsboy.entregas;
begin
  select * into v_entrega from jsboy.entregas where id = p_entrega_id for update;
  if not found then
    raise exception 'Entrega não encontrada.' using errcode = 'P0002';
  end if;

  if v_entrega.entregador_id is null then
    perform 1 from jsboy.entregadores where id = p_entregador_id and ativo for share;
    if not found then
      raise exception 'Selecione um entregador ativo.' using errcode = '22023';
    end if;

    update jsboy.entregas
    set entregador_id = p_entregador_id, status = 'ENTREGADOR_DESIGNADO'
    where id = p_entrega_id;

    insert into jsboy.historico_entregas (
      entrega_id, usuario_id, status_anterior, status_novo, entregador_novo_id
    ) values (
      p_entrega_id, v_usuario, v_entrega.status, 'ENTREGADOR_DESIGNADO', p_entregador_id
    );
  elsif v_entrega.entregador_id is distinct from p_entregador_id then
    raise exception 'Esta entrega já tem um entregador.' using errcode = '23505';
  end if;

  return (select to_jsonb(e) from jsboy.entregas_painel e where e.id = p_entrega_id);
end;
$$;

-- As funções públicas chamam a implementação no schema privado, que guarda as tabelas.
create function public.painel_proprietario() returns jsonb
language sql stable set search_path = ''
as $$ select jsboy.painel_proprietario(); $$;

create function public.buscar_clientes_proprietario(p_busca text) returns jsonb
language sql stable set search_path = ''
as $$ select jsboy.buscar_clientes_proprietario(p_busca); $$;

create function public.cadastrar_cliente_proprietario(p_nome text, p_telefone text) returns jsonb
language sql set search_path = ''
as $$ select jsboy.cadastrar_cliente_proprietario(p_nome, p_telefone); $$;

create function public.criar_entrega_proprietario(
  p_solicitacao_id uuid, p_cliente_id uuid, p_coleta text, p_destino text,
  p_destinatario text, p_telefone_destinatario text, p_mercadoria text,
  p_valor numeric, p_entregador_id uuid default null
) returns jsonb
language sql set search_path = ''
as $$
  select jsboy.criar_entrega_proprietario(
    p_solicitacao_id, p_cliente_id, p_coleta, p_destino,
    p_destinatario, p_telefone_destinatario, p_mercadoria, p_valor, p_entregador_id
  );
$$;

create function public.designar_entrega_proprietario(p_entrega_id uuid, p_entregador_id uuid) returns jsonb
language sql set search_path = ''
as $$ select jsboy.designar_entrega_proprietario(p_entrega_id, p_entregador_id); $$;

revoke all on all tables in schema jsboy from public, anon, authenticated, service_role;
revoke all on all sequences in schema jsboy from public, anon, authenticated, service_role;
revoke execute on all functions in schema jsboy from public, anon, authenticated, service_role;

revoke execute on function
  public.painel_proprietario(),
  public.buscar_clientes_proprietario(text),
  public.cadastrar_cliente_proprietario(text, text),
  public.criar_entrega_proprietario(uuid, uuid, text, text, text, text, text, numeric, uuid),
  public.designar_entrega_proprietario(uuid, uuid)
from public, anon, authenticated, service_role;

grant usage on schema jsboy to authenticated;
grant execute on function
  jsboy.painel_proprietario(),
  jsboy.buscar_clientes_proprietario(text),
  jsboy.cadastrar_cliente_proprietario(text, text),
  jsboy.criar_entrega_proprietario(uuid, uuid, text, text, text, text, text, numeric, uuid),
  jsboy.designar_entrega_proprietario(uuid, uuid),
  public.painel_proprietario(),
  public.buscar_clientes_proprietario(text),
  public.cadastrar_cliente_proprietario(text, text),
  public.criar_entrega_proprietario(uuid, uuid, text, text, text, text, text, numeric, uuid),
  public.designar_entrega_proprietario(uuid, uuid)
to authenticated;
