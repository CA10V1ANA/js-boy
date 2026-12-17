package com.ravtec.delivery.mapper;

import com.ravtec.delivery.dto.EntregaClienteResponse;
import com.ravtec.delivery.dto.EntregaOperacionalResponse;
import com.ravtec.delivery.dto.EntregaResponse;
import com.ravtec.delivery.dto.HistoricoClienteResponse;
import com.ravtec.delivery.dto.HistoricoEntregaResponse;
import com.ravtec.delivery.dto.HistoricoOperacionalResponse;
import com.ravtec.delivery.entity.Entrega;
import com.ravtec.delivery.service.EntregaStatusPolicy;
import org.springframework.stereotype.Component;

@Component
public class EntregaMapper {
    public EntregaResponse toResponse(Entrega entrega) {
        var historico = entrega.getHistorico().stream()
            .map(item -> new HistoricoEntregaResponse(
                item.getStatusAnterior(), item.getNovoStatus(), item.getUsuarioResponsavel().getNome(), item.getAlteradoEm()
            )).toList();
        return new EntregaResponse(
            entrega.getId(), entrega.getCodigo(), entrega.getCliente().getId(), entrega.getCliente().getNome(),
            entrega.getEntregador() == null ? null : entrega.getEntregador().getId(),
            entrega.getEntregador() == null ? null : entrega.getEntregador().getNome(),
            entrega.getEnderecoOrigem(), entrega.getBairroOrigem(), entrega.getEnderecoDestino(),
            entrega.getBairroDestino(), entrega.getDestinatarioNome(), entrega.getDestinatarioTelefone(),
            entrega.getDescricaoMercadoria(), entrega.getObservacoes(), entrega.getDistanciaKm(),
            entrega.getTaxaInicial(), entrega.getValorPorKm(), entrega.getValorCalculado(), entrega.getValorFinal(),
            entrega.getObservacaoValorManual(), entrega.getTipoVeiculo(), entrega.getOrigemPreco(),
            entrega.getAreaPrecoCodigo(), entrega.getAreaPrecoNome(), entrega.getTarifaBairro(),
            entrega.isPossuiRetorno(), entrega.getTaxaRetornoAplicada(), entrega.getTempoEsperaMinutos(),
            entrega.getTaxaEsperaAplicada(), entrega.getValorNegociado(), entrega.getStatus(),
            entrega.getVencimento(), entrega.getVencimentoAjustado(),
            entrega.getConcluidaEm(), entrega.getCriadoEm(),
            historico, entrega.getVersion(), entrega.getFormaPagamento(),
            EntregaStatusPolicy.podeEditar(entrega.getStatus()),
            EntregaStatusPolicy.podeDesignar(entrega.getStatus()),
            EntregaStatusPolicy.destinosPossiveis(entrega.getStatus(), entrega.getEntregador() != null)
        );
    }

    public EntregaClienteResponse toClienteResponse(Entrega entrega) {
        var historico = entrega.getHistorico().stream()
            .map(item -> new HistoricoClienteResponse(item.getStatusAnterior(), item.getNovoStatus(), item.getAlteradoEm()))
            .toList();
        return new EntregaClienteResponse(
            entrega.getId(), entrega.getCodigo(), entrega.getEnderecoOrigem(), entrega.getBairroOrigem(),
            entrega.getEnderecoDestino(), entrega.getBairroDestino(), entrega.getDestinatarioNome(),
            entrega.getDescricaoMercadoria(), entrega.getValorFinal(), entrega.getStatus(), entrega.getVencimento(),
            entrega.getConcluidaEm(), entrega.getCriadoEm(),
            entrega.getEntregador() == null ? null : entrega.getEntregador().getNome().strip().split("\\s+", 2)[0],
            entrega.getAgendadaFim(), entrega.getVencimentoAjustado(), historico
        );
    }

    public EntregaOperacionalResponse toOperacionalResponse(Entrega entrega) {
        var historico = entrega.getHistorico().stream()
            .map(item -> new HistoricoOperacionalResponse(item.getStatusAnterior(), item.getNovoStatus(), item.getAlteradoEm()))
            .toList();
        return new EntregaOperacionalResponse(
            entrega.getId(), entrega.getCodigo(), entrega.getCliente().getNome(), entrega.getEnderecoOrigem(),
            entrega.getBairroOrigem(), entrega.getEnderecoDestino(), entrega.getBairroDestino(),
            entrega.getDestinatarioNome(), entrega.getDestinatarioTelefone(), entrega.getDescricaoMercadoria(),
            entrega.getObservacoes(), entrega.getValorFinal(), entrega.getStatus(), entrega.getConcluidaEm(), entrega.getCriadoEm(),
            historico, entrega.getVersion()
        );
    }
}
