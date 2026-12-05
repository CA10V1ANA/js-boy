package com.ravtec.delivery.dto;

import com.ravtec.delivery.entity.StatusEntrega;
import java.math.BigDecimal;
import java.util.UUID;

public record DashboardEntregaResponse(
    UUID id, String codigo, String destinatarioNome, String bairroOrigem, String bairroDestino,
    String entregadorNome, StatusEntrega status, BigDecimal valorFinal
) {}
