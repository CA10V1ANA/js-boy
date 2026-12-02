package com.ravtec.delivery.service;

import static org.assertj.core.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

class ResendEmailClientTest {
    @Test void provedorOpcionalExigeConfiguracaoQuandoHabilitado() {
        assertThatThrownBy(() -> new ResendEmailClient(RestClient.builder(), "", "sender@example.invalid"))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("RESEND_API_KEY");
        assertThatThrownBy(() -> new ResendEmailClient(RestClient.builder(), "test-only", ""))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("RESEND_FROM");
        assertThatCode(() -> new ResendEmailClient(RestClient.builder(), "test-only", "sender@example.invalid"))
            .doesNotThrowAnyException();
    }
}
