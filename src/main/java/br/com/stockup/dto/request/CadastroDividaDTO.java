package br.com.stockup.dto.request;

import br.com.stockup.enums.FormaPagamento;
import br.com.stockup.enums.PeriodicidadePagamento;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class CadastroDividaDTO {
    @NotNull(message = "O cliente é obrigatório.")
    private Long clienteId;

    @NotNull(message = "O valor é obrigatório.")
    @Positive(message = "O valor deve ser maior que zero.")
    @Digits(integer = 10, fraction = 2, message = "O valor deve ter no máximo duas casas decimais.")
    private BigDecimal valorTotal;

    @NotNull(message = "A loja é obrigatória.")
    private Long lojaId;

    @NotNull(message = "A quantidade de parcelas é obrigatória.")
    @Positive(message = "A quantidade de parcelas deve ser maior que zero.")
    private Integer quantidadeParcelas;

    @NotNull(message = "O primeiro vencimento é obrigatório.")
    private LocalDate primeiroVencimento;

    @NotNull(message = "A periodicidade é obrigatória.")
    private PeriodicidadePagamento periodicidade;

    @NotNull(message = "A forma de pagamento é obrigatória.")
    private FormaPagamento formaPagamento;
}
