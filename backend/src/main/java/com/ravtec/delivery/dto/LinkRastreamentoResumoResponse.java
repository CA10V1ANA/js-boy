package com.ravtec.delivery.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record LinkRastreamentoResumoResponse(
    UUID id, String codigoPublico, OffsetDateTime expiraEm,
    OffsetDateTime revogadoEm, long acessos
) {}
