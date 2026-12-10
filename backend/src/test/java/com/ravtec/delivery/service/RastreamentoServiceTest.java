package com.ravtec.delivery.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.ravtec.delivery.entity.ConfiguracaoEmpresa;
import com.ravtec.delivery.entity.Entrega;
import com.ravtec.delivery.entity.LinkRastreamento;
import com.ravtec.delivery.entity.StatusEntrega;
import com.ravtec.delivery.exception.RecursoNaoEncontradoException;
import com.ravtec.delivery.repository.ConfiguracaoEmpresaRepository;
import com.ravtec.delivery.repository.LinkRastreamentoRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RastreamentoServiceTest {
    @Mock private LinkRastreamentoRepository repository;
    @Mock private EntregaAcessoService acessoService;
    @Mock private ConfiguracaoEmpresaRepository empresaRepository;
    @Mock private AuditoriaService auditoriaService;
    @InjectMocks private RastreamentoService service;

    @Test
    void tokenExpiradoNaoRetornaDados() throws Exception {
        String token = "token-publico-com-pelo-menos-32-caracteres";
        var link = link(token);
        link.setExpiraEm(OffsetDateTime.now().minusMinutes(1));
        when(repository.findByTokenHash(hash(token))).thenReturn(Optional.of(link));
        assertThatThrownBy(() -> service.consultarPublico(token))
            .isInstanceOf(RecursoNaoEncontradoException.class)
            .hasMessageContaining("expirado");
    }

    @Test
    void respostaPublicaContemSomenteLinhaDoTempoEContatoPublico() throws Exception {
        String token = "token-publico-com-pelo-menos-32-caracteres";
        var link = link(token);
        var config = new ConfiguracaoEmpresa();
        config.setNomeFantasia("JS Boy");
        config.setTelefone("85999999999");
        when(repository.findByTokenHash(hash(token))).thenReturn(Optional.of(link));
        when(empresaRepository.findAll()).thenReturn(List.of(config));

        var response = service.consultarPublico(token);

        assertThat(response.codigoPublico()).isEqualTo("JSB-PUBLICO");
        assertThat(response.status()).isEqualTo(StatusEntrega.EM_ROTA);
        assertThat(response.toString()).doesNotContain("85988887777", "documento", "valor");
        assertThat(link.getAcessos()).isEqualTo(1);
    }

    @Test
    void permiteRevogarPeloIdentificadorListadoEPreservaOMomentoDaRevogacao() {
        UUID entregaId = UUID.randomUUID();
        UUID linkId = UUID.randomUUID();
        var link = new LinkRastreamento();
        link.setId(linkId);
        link.setCodigoPublico("JSB-TESTE");
        when(repository.findByEntregaIdOrderByCriadoEmDesc(entregaId)).thenReturn(List.of(link));
        when(repository.findByIdAndEntregaId(linkId, entregaId)).thenReturn(Optional.of(link));

        var resumo = service.listar(entregaId).getFirst();
        assertThat(resumo.codigoPublico()).isEqualTo("JSB-TESTE");
        assertThat(resumo.revogadoEm()).isNull();
        service.revogar(entregaId, resumo.id());
        var primeiroHorario = service.listar(entregaId).getFirst().revogadoEm();

        service.revogar(entregaId, resumo.id());
        assertThat(primeiroHorario).isNotNull().isEqualTo(link.getRevogadoEm());
        verify(auditoriaService).registrar(eq("RASTREAMENTO_REVOGADO"), eq("ENTREGA"), eq(entregaId),
            isNull(), eq(Map.of("linkId", linkId)), isNull());
    }

    @Test
    void exigeQueOLinkPertençaAEntregaInformada() {
        UUID entregaId = UUID.randomUUID();
        UUID linkId = UUID.randomUUID();
        when(repository.findByIdAndEntregaId(linkId, entregaId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.revogar(entregaId, linkId))
            .isInstanceOf(RecursoNaoEncontradoException.class);
    }

    private LinkRastreamento link(String token) throws Exception {
        var entrega = new Entrega();
        entrega.setStatus(StatusEntrega.EM_ROTA);
        entrega.setDestinatarioTelefone("85988887777");
        entrega.setHistorico(new ArrayList<>());
        var link = new LinkRastreamento();
        link.setCodigoPublico("JSB-PUBLICO");
        link.setTokenHash(hash(token));
        link.setEntrega(entrega);
        link.setExpiraEm(OffsetDateTime.now().plusHours(1));
        return link;
    }

    private String hash(String value) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
            .digest(value.getBytes(StandardCharsets.UTF_8)));
    }
}
