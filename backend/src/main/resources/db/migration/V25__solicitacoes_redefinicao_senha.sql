create table solicitacoes_redefinicao_senha (
    id uuid primary key,
    usuario_id uuid not null references usuarios(id),
    solicitada_em timestamptz not null,
    resolvida_em timestamptz
);

create unique index uk_solicitacoes_redefinicao_senha_pendente
    on solicitacoes_redefinicao_senha (usuario_id) where resolvida_em is null;
create index ix_solicitacoes_redefinicao_senha_usuario_em
    on solicitacoes_redefinicao_senha (usuario_id, solicitada_em desc);

alter table solicitacoes_redefinicao_senha enable row level security;
revoke all on solicitacoes_redefinicao_senha from public;
do $$ declare p text; begin
    foreach p in array array['anon','authenticated'] loop
        if exists(select 1 from pg_roles where rolname=p) then
            execute format('revoke all on solicitacoes_redefinicao_senha from %I', p);
        end if;
    end loop;
end $$;
