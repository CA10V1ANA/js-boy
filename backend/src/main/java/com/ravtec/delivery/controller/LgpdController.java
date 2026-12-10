package com.ravtec.delivery.controller;

import com.ravtec.delivery.dto.SolicitacaoTitularResponse;
import com.ravtec.delivery.entity.StatusSolicitacaoTitular;
import com.ravtec.delivery.entity.TipoSolicitacaoTitular;
import com.ravtec.delivery.service.LgpdService;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/lgpd")
@PreAuthorize("hasRole('PROPRIETARIO')")
@RequiredArgsConstructor
public class LgpdController {
    private final LgpdService service;
    @GetMapping("/solicitacoes")
    public List<SolicitacaoTitularResponse> listar(@RequestParam(defaultValue = "false") boolean encerradas) {
        return service.listar(encerradas);
    }
    @PatchMapping("/solicitacoes/{id}")
    public SolicitacaoTitularResponse alterarStatus(@PathVariable UUID id, @RequestParam StatusSolicitacaoTitular status) {
        return service.alterarStatus(id, status);
    }
    @GetMapping("/clientes/{id}/exportacao")
    public Map<String, Object> exportar(@PathVariable UUID id) { return service.exportar(id); }
    @PostMapping("/clientes/{id}/solicitacoes")
    public Map<String, UUID> registrar(
        @PathVariable UUID id, @RequestParam TipoSolicitacaoTitular tipo,
        @RequestParam(required = false) String justificativa
    ) { return Map.of("id", service.registrar(id, tipo, justificativa)); }
    @PostMapping("/clientes/{id}/anonimizacao")
    public void anonimizar(@PathVariable UUID id, @RequestParam String justificativa,
                           @RequestParam(required = false) UUID solicitacaoId) {
        service.anonimizar(id, justificativa, solicitacaoId);
    }
}
