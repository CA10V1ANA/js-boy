package com.ravtec.delivery.service;

import com.ravtec.delivery.dto.DashboardEntregaResponse;
import com.ravtec.delivery.dto.DashboardEventoResponse;
import com.ravtec.delivery.dto.DashboardResumoResponse;
import com.ravtec.delivery.entity.StatusEntrega;
import com.ravtec.delivery.repository.ClienteRepository;
import com.ravtec.delivery.repository.EntregaRepository;
import com.ravtec.delivery.repository.EntregadorRepository;
import com.ravtec.delivery.repository.HistoricoEntregaRepository;
import com.ravtec.delivery.repository.PagamentoRepository;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private static final int LIMITE = 4;
    private static final PageRequest PRIMEIROS_REGISTROS = PageRequest.of(0, LIMITE);
    private static final List<StatusEntrega> STATUS_EM_ANDAMENTO = List.of(
        StatusEntrega.CONFIRMADA, StatusEntrega.AGENDADA, StatusEntrega.AGUARDANDO_ENTREGADOR,
        StatusEntrega.ENTREGADOR_DESIGNADO, StatusEntrega.COLETADA, StatusEntrega.EM_ROTA,
        StatusEntrega.TENTATIVA_FALHOU, StatusEntrega.EM_DEVOLUCAO
    );

    private final EntregaRepository entregaRepository;
    private final ClienteRepository clienteRepository;
    private final EntregadorRepository entregadorRepository;
    private final HistoricoEntregaRepository historicoRepository;
    private final PagamentoRepository pagamentoRepository;

    public record EntregasEmAndamento(BigDecimal valorEmTransito, List<DashboardEntregaResponse> entregas) {}
    public record Financeiro(BigDecimal valorRecebido, BigDecimal valorPendente) {}

    @Transactional(readOnly = true)
    public DashboardResumoResponse resumo() {
        var total = entregaRepository.count();
        var solicitadas = entregaRepository.countByStatus(StatusEntrega.SOLICITADA);
        var aguardando = solicitadas
            + entregaRepository.countByStatusAndEntregadorIsNull(StatusEntrega.AGUARDANDO_ENTREGADOR);
        var entregues = entregaRepository.countByStatus(StatusEntrega.ENTREGUE);
        var canceladas = entregaRepository.countByStatus(StatusEntrega.CANCELADA);
        var emAndamento = total
            - aguardando
            - entregues
            - canceladas
            - entregaRepository.countByStatus(StatusEntrega.DEVOLVIDA)
            - entregaRepository.countByStatus(StatusEntrega.FALHA_OPERACIONAL);

        return new DashboardResumoResponse(
            total,
            solicitadas,
            emAndamento,
            entregues,
            canceladas,
            entregaRepository.somarValorTotal(),
            clienteRepository.countByAtivoTrue(),
            entregadorRepository.countByAtivoTrue(),
            aguardando
        );
    }

    @Transactional(readOnly = true)
    public EntregasEmAndamento entregasEmAndamento() {
        return new EntregasEmAndamento(
            entregaRepository.somarValorPorStatus(STATUS_EM_ANDAMENTO),
            entregaRepository.consultarEntregasRecentesPorStatus(STATUS_EM_ANDAMENTO, PRIMEIROS_REGISTROS)
        );
    }

    @Transactional(readOnly = true)
    public Financeiro financeiro() {
        return new Financeiro(pagamentoRepository.somarSaldoFinanceiro(), pagamentoRepository.somarPendencias());
    }

    @Transactional(readOnly = true)
    public List<DashboardEventoResponse> atividade() {
        return Stream.concat(
                historicoRepository.consultarAtividadeRecente(PRIMEIROS_REGISTROS).stream(),
                pagamentoRepository.consultarAtividadeRecente(PRIMEIROS_REGISTROS).stream())
            .sorted(Comparator.comparing((DashboardEventoResponse evento) -> evento.quando().toInstant())
                .thenComparing(evento -> evento.id().toString()).reversed())
            .limit(LIMITE)
            .toList();
    }
}
