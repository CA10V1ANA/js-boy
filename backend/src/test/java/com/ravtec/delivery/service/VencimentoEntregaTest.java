package com.ravtec.delivery.service;

import com.ravtec.delivery.entity.Entrega;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class VencimentoEntregaTest {
    @Test
    void segueDataLocalDaJanelaAteOProprietarioAjustar() {
        var entrega = new Entrega();
        assertThat(entrega.getVencimento()).isNull();
        entrega.setFusoHorario("America/Fortaleza");
        entrega.setAgendadaInicio(OffsetDateTime.parse("2027-01-01T01:00:00Z"));
        assertThat(entrega.getVencimento()).isEqualTo(LocalDate.of(2026, 12, 31));
        entrega.setVencimentoAjustado(LocalDate.of(2027, 1, 5));
        entrega.setAgendadaInicio(OffsetDateTime.parse("2027-01-03T10:00:00Z"));
        assertThat(entrega.getVencimento()).isEqualTo(LocalDate.of(2027, 1, 5));
        entrega.setVencimentoAjustado(null);
        assertThat(entrega.getVencimento()).isEqualTo(LocalDate.of(2027, 1, 3));
    }
}
