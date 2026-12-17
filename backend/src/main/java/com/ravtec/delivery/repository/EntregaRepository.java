package com.ravtec.delivery.repository;

import com.ravtec.delivery.dto.DashboardEntregaResponse;
import com.ravtec.delivery.entity.Entrega;
import com.ravtec.delivery.entity.StatusEntrega;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;

public interface EntregaRepository extends JpaRepository<Entrega, UUID> {
    List<Entrega> findByClienteId(UUID clienteId);

    List<Entrega> findByCodigoContainingIgnoreCaseOrClienteNomeContainingIgnoreCase(String codigo, String clienteNome);

    List<Entrega> findByEntregadorUsuarioIdOrderByCriadoEmDesc(UUID usuarioId);

    Optional<Entrega> findByIdAndEntregadorUsuarioId(UUID id, UUID usuarioId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Entrega e where e.id = :id and e.entregador.usuario.id = :usuarioId")
    Optional<Entrega> findDoEntregadorParaAtualizacao(
        @Param("id") UUID id,
        @Param("usuarioId") UUID usuarioId
    );

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"entregador", "historico"})
    List<Entrega> findByClienteUsuarioIdOrderByCriadoEmDesc(UUID usuarioId);

    Optional<Entrega> findByIdAndClienteUsuarioId(UUID id, UUID usuarioId);

    List<Entrega> findByStatusAndConcluidaEmGreaterThanEqualAndConcluidaEmLessThanOrderByConcluidaEmAsc(
        StatusEntrega status, OffsetDateTime inicio, OffsetDateTime fim
    );

    List<Entrega> findByEntregadorUsuarioIdAndStatusAndConcluidaEmGreaterThanEqualAndConcluidaEmLessThanOrderByConcluidaEmAsc(
        UUID usuarioId, StatusEntrega status, OffsetDateTime inicio, OffsetDateTime fim
    );

    long countByStatus(StatusEntrega status);

    long countByStatusAndEntregadorIsNull(StatusEntrega status);

    @Query("select coalesce(sum(e.valorFinal), 0) from Entrega e where e.status <> com.ravtec.delivery.entity.StatusEntrega.CANCELADA")
    BigDecimal somarValorTotal();

    @Query("""
        select coalesce(sum(e.valorFinal), 0) from Entrega e where e.status in :status
        and (e.status <> com.ravtec.delivery.entity.StatusEntrega.AGUARDANDO_ENTREGADOR or e.entregador is not null)
        """)
    BigDecimal somarValorPorStatus(@Param("status") List<StatusEntrega> status);

    @Query("""
        select new com.ravtec.delivery.dto.DashboardEntregaResponse(
            e.id, e.codigo, e.destinatarioNome, e.bairroOrigem, e.bairroDestino, entregador.nome, e.status, e.valorFinal)
        from Entrega e left join e.entregador entregador
        where e.status in :status
        and (e.status <> com.ravtec.delivery.entity.StatusEntrega.AGUARDANDO_ENTREGADOR or entregador.id is not null)
        order by e.criadoEm desc, e.id desc
        """)
    List<DashboardEntregaResponse> consultarEntregasRecentesPorStatus(@Param("status") List<StatusEntrega> status, Pageable pagina);
}
