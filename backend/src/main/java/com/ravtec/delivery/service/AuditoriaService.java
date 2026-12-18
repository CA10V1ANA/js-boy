package com.ravtec.delivery.service;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import com.ravtec.delivery.dto.AuditoriaResponse;
import com.ravtec.delivery.entity.Auditoria;
import com.ravtec.delivery.repository.AuditoriaRepository;
import com.ravtec.delivery.security.IdentidadeAtual;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditoriaService {
    private final AuditoriaRepository auditoriaRepository;
    private final IdentidadeAtual identidadeAtual;
    private final ObjectMapper objectMapper;

    @Transactional
    public void registrar(
        String acao,
        String entidade,
        UUID entidadeId,
        Object valoresAnteriores,
        Object valoresPosteriores,
        String motivo
    ) {
        registrarComo(identidadeAtual.usuario(), acao, entidade, entidadeId, valoresAnteriores, valoresPosteriores, motivo);
    }

    void registrarRecuperacao(com.ravtec.delivery.entity.Usuario usuario) {
        registrarComo(usuario, "SENHA_REDEFINIDA_PELO_CLIENTE", "USUARIO", usuario.getId(), null, null, null);
    }

    private void registrarComo(
        com.ravtec.delivery.entity.Usuario usuario, String acao, String entidade, UUID entidadeId,
        Object valoresAnteriores, Object valoresPosteriores, String motivo
    ) {
        var auditoria = new Auditoria();
        auditoria.setUsuario(usuario);
        auditoria.setUsuarioNome(usuario.getNome());
        auditoria.setPerfil(usuario.getPerfilEfetivo());
        auditoria.setAcao(acao);
        auditoria.setEntidade(entidade);
        auditoria.setEntidadeId(entidadeId);
        auditoria.setValoresAnteriores(jsonSeguro(valoresAnteriores));
        auditoria.setValoresPosteriores(jsonSeguro(valoresPosteriores));
        auditoria.setMotivo(motivo == null || motivo.isBlank() ? null : motivo.trim());
        auditoria.setOcorridoEm(OffsetDateTime.now());
        auditoriaRepository.save(auditoria);
    }

    @Transactional(readOnly = true)
    public List<AuditoriaResponse> listar(String entidade, UUID usuarioId) {
        var registros = usuarioId != null
            ? auditoriaRepository.findTop200ByUsuarioIdOrderByOcorridoEmDesc(usuarioId)
            : entidade != null && !entidade.isBlank()
                ? auditoriaRepository.findTop200ByEntidadeIgnoreCaseOrderByOcorridoEmDesc(entidade.trim())
                : auditoriaRepository.findTop200ByOrderByOcorridoEmDesc();
        return registros.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<AuditoriaResponse> pagina(String entidade, int pagina) {
        var ordem = org.springframework.data.domain.Sort.by("ocorridoEm", "id").descending();
        var pedido = org.springframework.data.domain.PageRequest.of(pagina - 1, 8, ordem);
        var registros = entidade == null || entidade.isBlank() ? auditoriaRepository.findAll(pedido)
            : auditoriaRepository.findByEntidadeIgnoreCase(entidade.trim(), pedido);
        return registros.map(this::toResponse);
    }

    private AuditoriaResponse toResponse(Auditoria item) {
        return new AuditoriaResponse(
            item.getId(),
            item.getUsuario().getId(),
            item.getUsuarioNome(),
            item.getPerfil(),
            item.getAcao(),
            item.getEntidade(),
            item.getEntidadeId(),
            item.getValoresAnteriores(),
            item.getValoresPosteriores(),
            item.getMotivo(),
            item.getOcorridoEm()
        );
    }

    private String jsonSeguro(Object valor) {
        if (valor == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(valor);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Nao foi possivel registrar a auditoria", exception);
        }
    }
}
