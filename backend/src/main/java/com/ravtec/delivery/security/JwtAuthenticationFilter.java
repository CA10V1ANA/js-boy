package com.ravtec.delivery.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioDetailsService usuarioDetailsService;

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        var authorization = request.getHeader("Authorization");

        if (authorization == null || !authorization.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        var token = authorization.substring(7);
        JwtService.Identidade identidade;

        try {
            identidade = jwtService.identificar(token);
        } catch (RuntimeException exception) {
            filterChain.doFilter(request, response);
            return;
        }

        if (identidade.email() != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            usuarioDetailsService.buscarPrincipal(identidade).filter(UsuarioPrincipal::isEnabled).ifPresent(principal -> {
                var authentication = new UsernamePasswordAuthenticationToken(
                    principal,
                    null,
                    principal.getAuthorities()
                );
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            });
        }

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        var authenticatedPrincipal = authentication == null ? null : authentication.getPrincipal();

        try {
            if (authenticatedPrincipal instanceof UsuarioPrincipal principal) {
                MDC.put("user_id", principal.getId().toString());
            }
            filterChain.doFilter(request, response);
        } finally {
            MDC.remove("user_id");
        }
    }
}
