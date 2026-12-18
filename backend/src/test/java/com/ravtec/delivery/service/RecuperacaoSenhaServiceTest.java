package com.ravtec.delivery.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

import com.ravtec.delivery.entity.PerfilAcesso;
import com.ravtec.delivery.entity.Usuario;
import com.ravtec.delivery.exception.RecursoNaoEncontradoException;
import com.ravtec.delivery.repository.RefreshTokenRepository;
import com.ravtec.delivery.repository.UsuarioRepository;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

class RecuperacaoSenhaServiceTest {
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final RefreshTokenRepository refreshTokens = mock(RefreshTokenRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final LimiteRequisicoesPublicasService limitador = mock(LimiteRequisicoesPublicasService.class);
    private final CadastroClienteService cadastro = mock(CadastroClienteService.class);
    private final AuditoriaService auditoria = mock(AuditoriaService.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final RecuperacaoSenhaService service = new RecuperacaoSenhaService(
        usuarios, refreshTokens, encoder, limitador, cadastro, auditoria, jdbc,
        mock(com.ravtec.delivery.repository.PasswordResetTokenRepository.class), new TokenSeguroService()
    );

    @Test
    void solicitacoesParaDonoOuEmailDesconhecidoNaoCriamFila() {
        ReflectionTestUtils.setField(service, "minutosJanela", 60L);
        ReflectionTestUtils.setField(service, "limiteGlobal", 300);
        ReflectionTestUtils.setField(service, "limiteOrigem", 5);
        var dono = new Usuario();
        dono.setPerfil(PerfilAcesso.PROPRIETARIO);
        when(usuarios.findAtivoByEmailParaAtualizacao("dono@example.invalid")).thenReturn(Optional.of(dono));

        service.solicitar(" Dono@example.invalid ", "origem");
        service.solicitar("desconhecido@example.invalid", "origem");

        verify(limitador, times(2)).verificar("password-reset-global", "global", 300, Duration.ofHours(1));
        verify(limitador, times(2)).verificar("password-reset-source", "origem", 5, Duration.ofHours(1));
        verifyNoInteractions(jdbc, refreshTokens, encoder, auditoria);
    }

    @Test
    void solicitacaoInexistenteNaoAlteraSenhaNemSessao() {
        var id = UUID.randomUUID();
        when(jdbc.queryForList(
            "select usuario_id from solicitacoes_redefinicao_senha where id = ?", UUID.class, id
        )).thenReturn(List.of());

        assertThatThrownBy(() -> service.redefinir(id, "SenhaProvisoria123")).isInstanceOf(
            RecursoNaoEncontradoException.class
        );

        verifyNoInteractions(usuarios, refreshTokens, encoder, auditoria);
    }
}
