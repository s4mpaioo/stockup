package br.com.stockup.dto.response;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ErroResponseDTO {
    private Integer status;

    private String mensagem;
}
