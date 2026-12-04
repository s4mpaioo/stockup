package br.com.stockup.service;

import br.com.stockup.dto.request.CadastroDividaDTO;
import br.com.stockup.dto.request.RenegociarDividaDTO;
import br.com.stockup.dto.response.DividaResponseDTO;

import java.util.List;

public interface DividaService {
    List<DividaResponseDTO> listarDividas(Long lojaId);
    DividaResponseDTO buscarDivida(Long dividaId);
    void pagarParcela(Long parcelaId);
    void atualizarParcelasVencidas();
    void cadastrarDivida(CadastroDividaDTO cadastroDividaDTO);
    void desfazerPagamento(Long parcelaId);
    void quitarDivida(Long dividaId);
    void cancelarDivida(Long dividaId);
    void reativarDivida(Long dividaId);
    void renegociarDivida(Long dividaId, RenegociarDividaDTO renegociarDividaDTO);
}
