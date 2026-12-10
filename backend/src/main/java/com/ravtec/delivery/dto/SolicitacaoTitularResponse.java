package com.ravtec.delivery.dto;

import com.ravtec.delivery.entity.StatusSolicitacaoTitular;
import com.ravtec.delivery.entity.TipoSolicitacaoTitular;
import java.time.OffsetDateTime;
import java.util.UUID;

public record SolicitacaoTitularResponse(
    UUID id, UUID clienteId, String clienteNome, TipoSolicitacaoTitular tipo,
    StatusSolicitacaoTitular status, OffsetDateTime solicitadaEm, OffsetDateTime concluidaEm,
    String justificativa
) {}
