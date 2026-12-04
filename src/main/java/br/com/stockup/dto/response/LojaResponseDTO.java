package br.com.stockup.dto.response;

import br.com.stockup.enums.TipoLoja;
import br.com.stockup.model.Loja;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LojaResponseDTO {
    private Long id;
    private String nome;
    private TipoLoja tipo;
    private Integer alteracoesNomeRestantes;
    private Integer limiteEstoqueBaixo;

    public LojaResponseDTO(Loja loja) {
        this.id = loja.getId();
        this.nome = loja.getNome();
        this.tipo = loja.getTipo();
        this.alteracoesNomeRestantes = loja.getAlteracoesNomeRestantes();
        this.limiteEstoqueBaixo = loja.obterLimiteEstoqueBaixo();
    }
}
