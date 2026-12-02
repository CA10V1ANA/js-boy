package com.ravtec.delivery.repository;

import com.ravtec.delivery.entity.Auditoria;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditoriaRepository extends JpaRepository<Auditoria, UUID> {
    List<Auditoria> findTop200ByOrderByOcorridoEmDesc();
    List<Auditoria> findTop200ByEntidadeIgnoreCaseOrderByOcorridoEmDesc(String entidade);
    List<Auditoria> findTop200ByUsuarioIdOrderByOcorridoEmDesc(UUID usuarioId);
    org.springframework.data.domain.Page<Auditoria> findByEntidadeIgnoreCase(String entidade,
        org.springframework.data.domain.Pageable pageable);
    long countByUsuarioIdAndAcaoAndOcorridoEmGreaterThanEqual(
        UUID usuarioId, String acao, OffsetDateTime inicio
    );
}
