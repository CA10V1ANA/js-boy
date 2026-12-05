create index idx_historico_entregas_alterado on historico_entregas(alterado_em, id);
create index idx_pagamentos_criado on pagamentos(criado_em, id);
create index idx_entregas_criado on entregas(criado_em, id);
