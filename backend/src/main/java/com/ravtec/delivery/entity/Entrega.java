package com.ravtec.delivery.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "entregas")
public class Entrega extends BaseEntity {
    @Column(nullable = false, unique = true, length = 30)
    private String codigo;
    @ManyToOne(optional = false)
    private Cliente cliente;
    @ManyToOne
    private Entregador entregador;
    @Column(nullable = false, length = 180)
    private String enderecoOrigem;
    @Column(nullable = false, length = 80)
    private String bairroOrigem;
    @Column(nullable = false, length = 180)
    private String enderecoDestino;
    @Column(nullable = false, length = 80)
    private String bairroDestino;
    @Column(nullable = false, length = 140)
    private String destinatarioNome;
    @Column(nullable = false, length = 30)
    private String destinatarioTelefone;
    @Column(nullable = false, length = 255)
    private String descricaoMercadoria;
    @Column(length = 500)
    private String observacoes;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal distanciaKm = BigDecimal.ZERO;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal taxaInicial = BigDecimal.ZERO;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorPorKm = BigDecimal.ZERO;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorCalculado = BigDecimal.ZERO;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorFinal = BigDecimal.ZERO;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoVeiculo tipoVeiculo = TipoVeiculo.MOTO;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrigemPreco origemPreco = OrigemPreco.DISTANCIA;
    @Column(length = 30)
    private String areaPrecoCodigo;
    @Column(length = 80)
    private String areaPrecoNome;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal tarifaBairro = BigDecimal.ZERO;
    @Column(nullable = false)
    private boolean possuiRetorno;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal taxaRetornoAplicada = BigDecimal.ZERO;
    @Column(nullable = false)
    private Integer tempoEsperaMinutos = 0;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal taxaEsperaAplicada = BigDecimal.ZERO;
    @Column(precision = 10, scale = 2)
    private BigDecimal valorNegociado;
    @Column(length = 500)
    private String observacaoValorManual;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private StatusEntrega status = StatusEntrega.SOLICITADA;
    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private FormaPagamento formaPagamento = FormaPagamento.PIX;
    private OffsetDateTime concluidaEm;
    private OffsetDateTime rotaAlteradaEm;
    private LocalDate vencimentoAjustado;
    private OffsetDateTime agendadaInicio;

    public LocalDate getVencimento() {
        if (vencimentoAjustado != null || agendadaInicio == null) return vencimentoAjustado;
        var zona = fusoHorario == null || fusoHorario.isBlank() ? "America/Fortaleza" : fusoHorario;
        return agendadaInicio.atZoneSameInstant(ZoneId.of(zona)).toLocalDate();
    }

    private OffsetDateTime agendadaFim;
    @Column(length = 60)
    private String fusoHorario;
    @OneToMany(mappedBy = "entrega")
    private List<HistoricoEntrega> historico = new ArrayList<>();
    @Version
    private Long version;
}
