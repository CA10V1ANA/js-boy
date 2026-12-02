package com.ravtec.delivery.repository;

import com.ravtec.delivery.entity.Pagamento;
import com.ravtec.delivery.entity.TipoLancamentoFinanceiro;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PagamentoRepository extends JpaRepository<Pagamento, UUID> {
    List<Pagamento> findByEntregaClienteId(UUID clienteId);

    @Query("""
        select coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
            then p.valor else -p.valor end), 0) from Pagamento p
        where p.recebedor.usuario.id = :usuarioId and p.pagoEm >= :inicio and p.pagoEm < :fim
        """)
    BigDecimal somarRecebidoDoEntregadorNoPeriodo(@Param("usuarioId") UUID usuarioId,
        @Param("inicio") OffsetDateTime inicio, @Param("fim") OffsetDateTime fim);

    @Query("""
        select new com.ravtec.delivery.dto.PendenciaFinanceiraResponse(
            e.id, e.codigo, e.cliente.nome, e.valorFinal,
            coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
                then p.valor else -p.valor end), 0),
            e.valorFinal - coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
                then p.valor else -p.valor end), 0))
        from Entrega e left join Pagamento p on p.entrega = e
        where e.status <> com.ravtec.delivery.entity.StatusEntrega.CANCELADA
        group by e.id, e.codigo, e.cliente.nome, e.valorFinal
        having e.valorFinal > coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
            then p.valor else -p.valor end), 0)
        order by e.codigo, e.id
        """)
    List<com.ravtec.delivery.dto.PendenciaFinanceiraResponse> consultarPendencias();
    List<Pagamento> findByEntregaId(UUID entregaId);

    List<Pagamento> findByEntregaClienteUsuarioIdOrderByPagoEmDesc(UUID usuarioId);

    Optional<Pagamento> findByIdempotencyKey(String idempotencyKey);

    List<Pagamento> findByPagoEmGreaterThanEqualAndPagoEmLessThanOrderByPagoEmAsc(
        OffsetDateTime inicio, OffsetDateTime fim
    );

    @Query("""
        select coalesce(sum(
            case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
                then p.valor else -p.valor end
        ), 0)
        from Pagamento p
        where p.entrega.id = :entregaId
        """)
    BigDecimal somarSaldoPorEntrega(UUID entregaId);

    @Query("""
        select coalesce(sum(
            case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
                then p.valor else -p.valor end
        ), 0)
        from Pagamento p
        where p.entrega.id in :entregaIds
        """)
    BigDecimal somarSaldoPorEntregas(@Param("entregaIds") List<UUID> entregaIds);

    @Query("""
        select coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
            then p.valor else -p.valor end), 0) from Pagamento p
        where p.entrega.id in :entregaIds and p.pagoEm < :fim
        """)
    BigDecimal somarSaldoPorEntregasAte(@Param("entregaIds") List<UUID> entregaIds,
        @Param("fim") OffsetDateTime fim);

    @Query("""
        select coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
            then p.valor else -p.valor end), 0) from Pagamento p
        where p.pagoEm >= :inicio and p.pagoEm < :fim
        """)
    BigDecimal somarSaldoNoPeriodo(@Param("inicio") OffsetDateTime inicio, @Param("fim") OffsetDateTime fim);

    @Query("""
        select coalesce(sum(p.valor), 0)
        from Pagamento p
        where p.lancamentoOriginal.id = :originalId
          and p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.ESTORNO
        """)
    BigDecimal somarEstornosDoLancamento(UUID originalId);

    @Query("""
        select coalesce(sum(
            case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
                then p.valor else -p.valor end
        ), 0)
        from Pagamento p
        """)
    BigDecimal somarSaldoFinanceiro();

    long countByTipo(TipoLancamentoFinanceiro tipo);
}
