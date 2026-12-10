package com.ravtec.delivery.repository;
import com.ravtec.delivery.entity.SolicitacaoTitular;
import com.ravtec.delivery.entity.StatusSolicitacaoTitular;
import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface SolicitacaoTitularRepository extends JpaRepository<SolicitacaoTitular, UUID> {
    List<SolicitacaoTitular> findTop200ByStatusInOrderBySolicitadaEmDesc(Collection<StatusSolicitacaoTitular> status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SolicitacaoTitular s where s.id = :id")
    Optional<SolicitacaoTitular> buscarParaAtualizacao(@Param("id") UUID id);
}
