package com.ravtec.delivery.repository;

import com.ravtec.delivery.entity.LinkRastreamento;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface LinkRastreamentoRepository extends JpaRepository<LinkRastreamento, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<LinkRastreamento> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<LinkRastreamento> findByIdAndEntregaId(UUID id, UUID entregaId);

    List<LinkRastreamento> findByEntregaIdOrderByCriadoEmDesc(UUID entregaId);
}
