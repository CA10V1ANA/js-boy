package com.ravtec.delivery.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record FechamentoFinanceiroResponse(
    UUID id,
    LocalDate inicio,
    LocalDate fim,
    OffsetDateTime fechadoEm,
    OffsetDateTime reabertoEm,
    String motivoReabertura,
    Long versao
) {}
