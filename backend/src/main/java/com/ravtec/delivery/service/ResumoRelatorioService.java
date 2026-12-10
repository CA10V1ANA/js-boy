package com.ravtec.delivery.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ResumoRelatorioService {
    private final JdbcTemplate jdbc;
    private final PagamentoService pagamentos;

    @Value("${app.business-zone:America/Fortaleza}")
    private String zona;

    public record Entregas(long total, long entregues, long canceladas) {}
    public record Cliente(UUID id, String nome, long quantidade) {}
    public record Forma(String forma, long quantidade) {}
    public record Mes(String mes, BigDecimal valor) {}
    public record Resumo(BigDecimal valorRecebido, BigDecimal valorPendente, long pagamentosRegistrados,
        Entregas entregas, List<Cliente> clientes, List<Forma> formas, List<Mes> meses) {}

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Resumo consultar() {
        var financeiro = pagamentos.relatorio();
        var entregas = jdbc.queryForObject("""
            select count(*), count(*) filter (where status='ENTREGUE'), count(*) filter (where status='CANCELADA')
            from entregas
            """, (rs, i) -> new Entregas(rs.getLong(1), rs.getLong(2), rs.getLong(3)));
        var clientes = jdbc.query("""
            select c.id, c.nome, count(*) as quantidade from entregas e join clientes c on c.id=e.cliente_id
            where e.status <> 'CANCELADA'
            group by c.id, c.nome order by quantidade desc, c.nome, c.id limit 4
            """, (rs, i) -> new Cliente(rs.getObject(1, UUID.class), rs.getString(2), rs.getLong(3)));
        var formas = jdbc.query("""
            select p.forma_pagamento, count(*) as quantidade
            from pagamentos p join entregas e on e.id = p.entrega_id
            where p.tipo = 'RECEBIMENTO' and e.status <> 'CANCELADA'
            group by p.forma_pagamento order by quantidade desc, p.forma_pagamento
            """, (rs, i) -> new Forma(rs.getString(1), rs.getLong(2)));
        var meses = jdbc.query("""
            select * from (
                select to_char(timezone(?, pago_em), 'YYYY-MM') as mes,
                    sum(case when tipo = 'ESTORNO' then -valor else valor end) as valor
                from pagamentos where tipo in ('RECEBIMENTO', 'ESTORNO')
                group by 1 order by 1 desc limit 6
            ) ultimos order by mes
            """, (rs, i) -> new Mes(rs.getString(1), rs.getBigDecimal(2)), zona);
        return new Resumo(financeiro.valorRecebido(), financeiro.valorPendente(), financeiro.pagamentosRegistrados(),
            entregas, clientes, formas, meses);
    }
}
