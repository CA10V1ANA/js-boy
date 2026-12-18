package com.ravtec.delivery.controller;

import com.ravtec.delivery.service.RecuperacaoSenhaService;
import com.ravtec.delivery.service.RecuperacaoSenhaService.SolicitacaoPendente;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/solicitacoes-de-acesso")
@PreAuthorize("hasRole('PROPRIETARIO')")
@RequiredArgsConstructor
public class SolicitacaoAcessoController {
    private final RecuperacaoSenhaService recuperacao;

    @GetMapping
    public List<SolicitacaoPendente> listar() {
        return recuperacao.listarPendentes();
    }

    public record Confirmacao(@jakarta.validation.constraints.AssertTrue boolean identidadeConfirmada) {}

    @PostMapping("/{id}/autorizar")
    public RecuperacaoSenhaService.Autorizacao autorizar(@PathVariable UUID id, @Valid @RequestBody Confirmacao request) {
        return recuperacao.autorizar(id);
    }

    @PostMapping("/{id}/redefinir-senha")
    public ResponseEntity<Void> redefinir(@PathVariable UUID id, @Valid @RequestBody NovaSenha request) {
        recuperacao.redefinir(id, request.senha());
        return ResponseEntity.noContent().build();
    }

    public record NovaSenha(@NotBlank @Size(min = 12, max = 72) String senha) {}
}
