package br.com.stockup.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Email;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CadastroClienteDTO {
    @NotBlank(message = "O nome é obrigatório.")
    private String nome;

    @Email(message = "Informe um email válido.")
    private String email;

    @Pattern(regexp = "^$|^\\(?\\d{2}\\)?\\s?9?\\d{4}-?\\d{4}$",
            message = "Informe um telefone válido, com DDD. Exemplo: (62) 98564-3715.")
    private String telefone;

    @NotNull(message = "A loja é obrigatória.")
    private Long lojaId;
}
