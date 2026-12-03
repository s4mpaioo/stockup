package br.com.stockup.service.impl;

import br.com.stockup.dto.request.CadastroDividaDTO;
import br.com.stockup.dto.response.DividaResponseDTO;
import br.com.stockup.enums.StatusParcela;
import br.com.stockup.exception.RegraDeNegocioException;
import br.com.stockup.model.Cliente;
import br.com.stockup.model.Divida;
import br.com.stockup.model.Loja;
import br.com.stockup.model.Parcela;
import br.com.stockup.repository.ClienteRepository;
import br.com.stockup.repository.DividaRepository;
import br.com.stockup.repository.LojaRepository;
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
    private final LojaRepository lojaRepository;
    private final ClienteRepository clienteRepository;

    public DividaServiceImpl(ParcelaRepository parcelaRepository, DividaRepository dividaRepository,
                             LojaRepository lojaRepository, ClienteRepository clienteRepository) {
        this.parcelaRepository = parcelaRepository;
        this.dividaRepository = dividaRepository;
        this.lojaRepository = lojaRepository;
        this.clienteRepository = clienteRepository;
    }

    @Override
    @Transactional
    public List<DividaResponseDTO> listarDividas(Long lojaId) {
        List<Divida> dividas = dividaRepository.findByLojaId(lojaId);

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
    public void cadastrarDivida(CadastroDividaDTO cadastroDividaDTO) {
        Loja loja = lojaRepository.findById(cadastroDividaDTO.getLojaId())
                .orElseThrow(() -> new RegraDeNegocioException("Loja não encontrada."));

        Cliente cliente = clienteRepository.findById(cadastroDividaDTO.getClienteId())
                .orElseThrow(() -> new RegraDeNegocioException("Cliente não encontrado."));

        if (cliente.getLoja() == null || !cliente.getLoja().getId().equals(loja.getId())) {
            throw new RegraDeNegocioException("O cliente não pertence à loja informada.");
        }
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
