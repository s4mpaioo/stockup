package br.com.stockup.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AlterarNomeLojaDTO {
    @NotBlank(message = "O nome da loja é obrigatório.")
    @Size(max = 100, message = "O nome da loja deve possuir no máximo 100 caracteres.")
    private String nome;
}
