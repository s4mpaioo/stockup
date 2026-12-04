package br.com.stockup.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EditarUsuarioDTO {
    @NotBlank(message = "O nome é obrigatório.")
    @Size(max = 120, message = "O nome deve possuir no máximo 120 caracteres.")
    @Pattern(regexp = "^(.*\\p{L}){3}.*$", message = "O nome precisa ter pelo menos 3 letras.")
    private String nome;
}
