package com.ravtec.delivery.repository;

import com.ravtec.delivery.dto.DashboardEventoResponse;
import com.ravtec.delivery.entity.HistoricoEntrega;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface HistoricoEntregaRepository extends JpaRepository<HistoricoEntrega, UUID> {
    @Query("""
        select new com.ravtec.delivery.dto.DashboardEventoResponse(
            h.id, h.alteradoEm, e.cliente.nome, e.destinatarioNome, h.novoStatus)
        from HistoricoEntrega h join h.entrega e
        order by h.alteradoEm desc, h.id desc
        """)
    List<DashboardEventoResponse> consultarAtividadeRecente(Pageable pagina);
}

