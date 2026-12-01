package br.com.stockup.dto.response;

import br.com.stockup.enums.TipoLoja;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginResponseDTO {
    private Long id;

    private String nome;

    private String email;

    private Long lojaId;

    private String nomeLoja;

    private TipoLoja tipoLoja;
}

