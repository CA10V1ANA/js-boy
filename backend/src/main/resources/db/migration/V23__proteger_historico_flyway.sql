-- Supabase can grant access to tables created before V19 changes the default privileges.
alter table flyway_schema_history enable row level security;
revoke all privileges on table flyway_schema_history from public;

do $$
declare
    papel text;
begin
    foreach papel in array array['anon', 'authenticated'] loop
        if exists (select 1 from pg_roles where rolname = papel) then
            execute format('revoke all privileges on table flyway_schema_history from %I', papel);
        end if;
    end loop;
end $$;
