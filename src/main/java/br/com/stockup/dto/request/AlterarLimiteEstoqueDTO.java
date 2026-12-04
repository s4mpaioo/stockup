package br.com.stockup.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AlterarLimiteEstoqueDTO {
    @NotNull(message = "O limite é obrigatório.")
    @PositiveOrZero(message = "O limite não pode ser negativo.")
    @Max(value = 1000, message = "O limite deve ser no máximo 1000.")
    private Integer limiteEstoqueBaixo;
}
