package br.com.stockup.service.impl;

import br.com.stockup.dto.request.CadastroDividaDTO;
import br.com.stockup.dto.request.RenegociarDividaDTO;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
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

        Cliente cliente = clienteRepository.findByIdAndExcluidoFalse(cadastroDividaDTO.getClienteId())
                .orElseThrow(() -> new RegraDeNegocioException("Cliente não encontrado."));

        if (cliente.getLoja() == null || !cliente.getLoja().getId().equals(loja.getId())) {
            throw new RegraDeNegocioException("O cliente não pertence à loja informada.");
        }

        Divida divida = new Divida();
        divida.setCliente(cliente);
        divida.setLoja(loja);
        divida.setValorTotal(cadastroDividaDTO.getValorTotal());
        divida.setQuantidadeParcelas(cadastroDividaDTO.getQuantidadeParcelas());
        divida.setPeriodicidade(cadastroDividaDTO.getPeriodicidade());
        divida.setFormaPagamento(cadastroDividaDTO.getFormaPagamento());
        divida.setQuitada(false);

        adicionarParcelas(divida, cadastroDividaDTO.getValorTotal(), cadastroDividaDTO.getQuantidadeParcelas(),
                cadastroDividaDTO.getPrimeiroVencimento());

        dividaRepository.save(divida);
    }

    private void adicionarParcelas(Divida divida, BigDecimal valor, Integer quantidadeParcelas,
                                   LocalDate primeiroVencimento) {
        List<BigDecimal> valores = CalculadoraParcelas.dividirValor(valor, quantidadeParcelas);
        int parcelasExistentes = divida.getParcelas().size();

        for (int i = 0; i < valores.size(); i++) {
            LocalDate vencimento = CalculadoraParcelas.calcularVencimento(
                    primeiroVencimento, divida.getPeriodicidade(), i);

            Parcela parcela = new Parcela();
            parcela.setNumero(parcelasExistentes + i + 1);
            parcela.setValor(valores.get(i));
            parcela.setDataVencimento(vencimento);
            parcela.setPaga(false);
            parcela.setStatusParcela(obterStatusEmAberto(vencimento));
            parcela.setDivida(divida);
            divida.getParcelas().add(parcela);
        }
    }

    private StatusParcela obterStatusEmAberto(LocalDate vencimento) {
        return vencimento.isBefore(LocalDate.now()) ? StatusParcela.ATRASADA : StatusParcela.PENDENTE;
    }

    private void marcarComoPaga(Parcela parcela) {
        parcela.setPaga(true);
        parcela.setStatusParcela(StatusParcela.PAGA);
        parcela.setDataPagamento(LocalDate.now());
    }

    @Override
    @Transactional
    public void desfazerPagamento(Long parcelaId) {
        Parcela parcela = parcelaRepository.findById(parcelaId)
                .orElseThrow(() -> new RegraDeNegocioException("Parcela não encontrada."));

        if (!Boolean.TRUE.equals(parcela.getPaga())) {
            throw new RegraDeNegocioException("A parcela não está paga.");
        }

        validarNaoCancelada(parcela.getDivida());

        parcela.setPaga(false);
        parcela.setDataPagamento(null);
        parcela.setStatusParcela(obterStatusEmAberto(parcela.getDataVencimento()));
        parcela.getDivida().setQuitada(false);

        parcelaRepository.save(parcela);
        dividaRepository.save(parcela.getDivida());
    }

    @Override
    @Transactional
    public void quitarDivida(Long dividaId) {
        Divida divida = buscarDividaEmAberto(dividaId);

        divida.getParcelas().stream()
                .filter(parcela -> !Boolean.TRUE.equals(parcela.getPaga()))
                .forEach(this::marcarComoPaga);
        divida.setQuitada(true);

        dividaRepository.save(divida);
    }

    @Override
    @Transactional
    public void renegociarDivida(Long dividaId, RenegociarDividaDTO renegociarDividaDTO) {
        if (renegociarDividaDTO.getPrimeiroVencimento().isBefore(LocalDate.now())) {
            throw new RegraDeNegocioException("O primeiro vencimento não pode estar no passado.");
        }

        Divida divida = buscarDividaEmAberto(dividaId);

        divida.getParcelas().removeIf(parcela -> !Boolean.TRUE.equals(parcela.getPaga()));
        divida.getParcelas().sort(Comparator.comparing(Parcela::getNumero));

        BigDecimal valorPago = BigDecimal.ZERO;
        for (int i = 0; i < divida.getParcelas().size(); i++) {
            Parcela parcelaPaga = divida.getParcelas().get(i);
            parcelaPaga.setNumero(i + 1);
            valorPago = valorPago.add(parcelaPaga.getValor());
        }

        divida.setPeriodicidade(renegociarDividaDTO.getPeriodicidade());
        divida.setFormaPagamento(renegociarDividaDTO.getFormaPagamento());
        divida.setValorTotal(valorPago.add(renegociarDividaDTO.getValorRestante()));

        adicionarParcelas(divida, renegociarDividaDTO.getValorRestante(),
                renegociarDividaDTO.getQuantidadeParcelas(), renegociarDividaDTO.getPrimeiroVencimento());
        divida.setQuantidadeParcelas(divida.getParcelas().size());

        dividaRepository.save(divida);
    }

    @Override
    @Transactional
    public void cancelarDivida(Long dividaId) {
        Divida divida = buscarDividaEmAberto(dividaId);
        divida.setCancelada(true);

        dividaRepository.save(divida);
    }

    @Override
    @Transactional
    public void reativarDivida(Long dividaId) {
        Divida divida = dividaRepository.findById(dividaId)
                .orElseThrow(() -> new RegraDeNegocioException("Dívida não encontrada."));

        if (!divida.isCancelada()) {
            throw new RegraDeNegocioException("A dívida não está cancelada.");
        }

        divida.setCancelada(false);
        dividaRepository.save(divida);
    }

    private void validarNaoCancelada(Divida divida) {
        if (divida.isCancelada()) {
            throw new RegraDeNegocioException("A dívida está cancelada.");
        }
    }

    private Divida buscarDividaEmAberto(Long dividaId) {
        Divida divida = dividaRepository.findById(dividaId)
                .orElseThrow(() -> new RegraDeNegocioException("Dívida não encontrada."));

        validarNaoCancelada(divida);

        boolean possuiParcelaEmAberto = divida.getParcelas().stream()
                .anyMatch(parcela -> !Boolean.TRUE.equals(parcela.getPaga()));

        if (!possuiParcelaEmAberto) {
            throw new RegraDeNegocioException("A dívida já está quitada.");
        }

        return divida;
    }

    @Override
    @Transactional
    public void pagarParcela(Long parcelaId) {
        Parcela parcela = parcelaRepository.findById(parcelaId)
                .orElseThrow(() -> new RegraDeNegocioException("Parcela não encontrada."));

        if (Boolean.TRUE.equals(parcela.getPaga())) {
            throw new RegraDeNegocioException("A parcela já está paga.");
        }

        Divida divida = parcela.getDivida();
        validarNaoCancelada(divida);

        boolean possuiAnteriorEmAberto = divida.getParcelas().stream()
                .anyMatch(item -> item.getNumero() < parcela.getNumero() && !Boolean.TRUE.equals(item.getPaga()));

        if (possuiAnteriorEmAberto) {
            throw new RegraDeNegocioException("Pague a parcela anterior primeiro.");
        }

        marcarComoPaga(parcela);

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
