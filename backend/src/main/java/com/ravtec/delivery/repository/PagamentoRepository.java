package com.ravtec.delivery.repository;

import com.ravtec.delivery.dto.DashboardEventoResponse;
import com.ravtec.delivery.entity.Pagamento;
import com.ravtec.delivery.entity.TipoLancamentoFinanceiro;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PagamentoRepository extends JpaRepository<Pagamento, UUID> {
    String VALOR_RECEBIDO = """
        coalesce(sum(case when p.tipo = com.ravtec.delivery.entity.TipoLancamentoFinanceiro.RECEBIMENTO
            then p.valor else -p.valor end), 0)
        """;

    String ENTREGAS_COM_PENDENCIA = """
        from Entrega e left join Pagamento p on p.entrega = e
        where e.status <> com.ravtec.delivery.entity.StatusEntrega.CANCELADA
        group by e.id, e.codigo, e.cliente.nome, e.valorFinal
        having e.valorFinal >
        """ + VALOR_RECEBIDO;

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
        """ + VALOR_RECEBIDO + ", e.valorFinal - " + VALOR_RECEBIDO + ")\n"
        + ENTREGAS_COM_PENDENCIA + "order by e.codigo, e.id")
    List<com.ravtec.delivery.dto.PendenciaFinanceiraResponse> consultarPendencias();

    @Query("select coalesce(sum(pendencia.valor), 0) from (select e.valorFinal - "
        + VALOR_RECEBIDO + "as valor\n" + ENTREGAS_COM_PENDENCIA + ") pendencia")
    BigDecimal somarPendencias();

    @Query("""
        select new com.ravtec.delivery.dto.DashboardEventoResponse(
            p.id, p.criadoEm, p.entrega.cliente.nome, p.valor, p.formaPagamento, p.tipo)
        from Pagamento p
        order by p.criadoEm desc, p.id desc
        """)
    List<DashboardEventoResponse> consultarAtividadeRecente(Pageable pagina);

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
