package br.com.stockup.dto.response;

import br.com.stockup.enums.FormaPagamento;
import br.com.stockup.enums.PeriodicidadePagamento;
import br.com.stockup.model.Divida;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
public class DividaResponseDTO {
    private Long dividaId;

    private BigDecimal valorTotal;

    private Integer quantidadeParcelas;

    private PeriodicidadePagamento periodicidade;

    private Boolean quitada;

    private boolean cancelada;

    private FormaPagamento formaPagamento;

    private Long vendaId;

    private Long clienteId;

    private String clienteNome;

    private Long lojaId;

    private List<ParcelaResponseDTO> parcelas;

    public DividaResponseDTO(Divida divida) {
        this.dividaId = divida.getId();
        this.valorTotal = divida.getValorTotal();
        this.quantidadeParcelas = divida.getQuantidadeParcelas();
        this.periodicidade = divida.getPeriodicidade();
        this.quitada = divida.getQuitada();
        this.cancelada = divida.isCancelada();
        this.formaPagamento = divida.getFormaPagamento();
        this.clienteId = divida.getCliente().getId();
        this.clienteNome = divida.getCliente().getNome();
        this.lojaId = divida.getLoja().getId();
        this.parcelas = divida.getParcelas()
                .stream()
                .map(ParcelaResponseDTO::new)
                .toList();

        if (divida.getVenda() != null) {
            this.vendaId = divida.getVenda().getId();
        }
    }
}
