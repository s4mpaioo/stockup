package br.com.stockup.service.impl;

import br.com.stockup.dto.response.DividaResponseDTO;
import br.com.stockup.enums.StatusParcela;
import br.com.stockup.exception.RegraDeNegocioException;
import br.com.stockup.model.Divida;
import br.com.stockup.model.Parcela;
import br.com.stockup.repository.DividaRepository;
import br.com.stockup.repository.ParcelaRepository;
import br.com.stockup.service.DividaService;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class DividaServiceImpl implements DividaService {

    private final ParcelaRepository parcelaRepository;
    private final DividaRepository dividaRepository;

    public DividaServiceImpl(ParcelaRepository parcelaRepository, DividaRepository dividaRepository) {
        this.parcelaRepository = parcelaRepository;
        this.dividaRepository = dividaRepository;
    }

    @Override
    @Transactional
    public List<DividaResponseDTO> listarDividas(Long lojaId) {
        List<Divida> dividas = dividaRepository.findByVenda_Loja_Id(lojaId);

        return dividas.stream()
                .map(DividaResponseDTO::new)
                .toList();
    }

    @Override
    @Transactional
    public DividaResponseDTO buscarDivida(Long dividaId) {
        Divida divida = dividaRepository.findById(dividaId)
                .orElseThrow(() -> new RegraDeNegocioException("Dívida não encontrada."));

        return new DividaResponseDTO(divida);
    }

    @Override
    @Transactional
    public void pagarParcela(Long parcelaId) {
        Parcela parcela = parcelaRepository.findById(parcelaId)
                .orElseThrow(() -> new RegraDeNegocioException("Parcela não encontrada."));

        if (Boolean.TRUE.equals(parcela.getPaga())) {
            throw new RegraDeNegocioException("A parcela já está paga.");
        }

        parcela.setPaga(true);
        parcela.setStatusParcela(StatusParcela.PAGA);
        parcela.setDataPagamento(LocalDate.now());

        Divida divida = parcela.getDivida();
        boolean todasParcelasPagas = divida.getParcelas()
                .stream()
                .allMatch(item -> Boolean.TRUE.equals(item.getPaga()));

        divida.setQuitada(todasParcelasPagas);

        parcelaRepository.save(parcela);
        dividaRepository.save(divida);
    }

    @Override
    @Transactional
    public void atualizarParcelasVencidas() {
        List<Parcela> parcelasVencidas = parcelaRepository
                .findByPagaFalseAndDataVencimentoBefore(LocalDate.now());

        parcelasVencidas.forEach(parcela ->
                parcela.setStatusParcela(StatusParcela.ATRASADA));

        parcelaRepository.saveAll(parcelasVencidas);
    }
}
