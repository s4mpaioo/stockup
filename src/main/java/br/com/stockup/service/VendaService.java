package br.com.stockup.service;

import br.com.stockup.dto.response.ProdutoVendidoResponseDTO;
import java.time.LocalDate;
import br.com.stockup.dto.request.CadastroVendaDTO;
import br.com.stockup.dto.response.VendaResponseDTO;

import java.util.List;

public interface VendaService {

    void realizarVenda(CadastroVendaDTO cadastroVendaDTO);

    List<VendaResponseDTO> listarVendas(Long lojaId);

    List<ProdutoVendidoResponseDTO> listarProdutosMaisVendidos(Long lojaId, LocalDate inicio, LocalDate fim);
}
