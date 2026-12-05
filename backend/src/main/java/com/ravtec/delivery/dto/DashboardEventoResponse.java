package com.ravtec.delivery.dto;

import com.ravtec.delivery.entity.FormaPagamento;
import com.ravtec.delivery.entity.StatusEntrega;
import com.ravtec.delivery.entity.TipoLancamentoFinanceiro;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record DashboardEventoResponse(
    UUID id, OffsetDateTime quando, String clienteNome, String destinatarioNome, StatusEntrega status,
    BigDecimal valor, FormaPagamento formaPagamento, TipoLancamentoFinanceiro tipoLancamento
) {
    public DashboardEventoResponse(UUID id, OffsetDateTime quando, String clienteNome, String destinatarioNome, StatusEntrega status) {
        this(id, quando, clienteNome, destinatarioNome, status, null, null, null);
    }

    public DashboardEventoResponse(UUID id, OffsetDateTime quando, String clienteNome, BigDecimal valor,
                                   FormaPagamento formaPagamento, TipoLancamentoFinanceiro tipoLancamento) {
        this(id, quando, clienteNome, null, null, valor, formaPagamento, tipoLancamento);
    }
}
