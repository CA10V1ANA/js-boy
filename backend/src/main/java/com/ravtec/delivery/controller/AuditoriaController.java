package com.ravtec.delivery.controller;

import com.ravtec.delivery.dto.AuditoriaResponse;
import com.ravtec.delivery.service.AuditoriaService;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auditorias")
@RequiredArgsConstructor
@PreAuthorize("hasRole('PROPRIETARIO')")
public class AuditoriaController {
    private final AuditoriaService auditoriaService;

    public record Pagina(List<AuditoriaResponse> items, long total) {}

    @GetMapping("/pagina")
    public Pagina pagina(@RequestParam(defaultValue = "1") int pagina,
        @RequestParam(required = false) String entidade) {
        if (pagina < 1) throw new IllegalArgumentException("Página inválida");
        var resultado = auditoriaService.pagina(entidade, pagina);
        return new Pagina(resultado.getContent(), resultado.getTotalElements());
    }

    @GetMapping
    public List<AuditoriaResponse> listar(
        @RequestParam(required = false) String entidade,
        @RequestParam(required = false) UUID usuarioId
    ) {
        return auditoriaService.listar(entidade, usuarioId);
    }
}
