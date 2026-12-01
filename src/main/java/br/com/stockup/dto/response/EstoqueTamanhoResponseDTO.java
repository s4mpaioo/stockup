package br.com.stockup.dto.response;

import br.com.stockup.enums.Tamanho;
import br.com.stockup.model.EstoqueTamanho;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EstoqueTamanhoResponseDTO {

    private Long id;
    private Tamanho tamanho;
    private Integer quantidade;

    public EstoqueTamanhoResponseDTO(EstoqueTamanho estoqueTamanho) {
        this.id = estoqueTamanho.getId();
        this.tamanho = estoqueTamanho.getTamanho();
        this.quantidade = estoqueTamanho.getQuantidade();
    }
}
