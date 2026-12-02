package com.ravtec.delivery.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClienteDespachoRequest(
    @NotBlank @Size(max = 140) String nome,
    @NotBlank @Size(max = 30) String telefone
) {}
