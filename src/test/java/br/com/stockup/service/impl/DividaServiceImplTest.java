package br.com.stockup.service.impl;

import br.com.stockup.enums.StatusParcela;
import br.com.stockup.enums.TipoLoja;
import br.com.stockup.model.Cliente;
import br.com.stockup.model.Divida;
import br.com.stockup.model.Loja;
import br.com.stockup.model.Parcela;
import br.com.stockup.model.Venda;
import br.com.stockup.repository.DividaRepository;
import br.com.stockup.repository.ParcelaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DividaServiceImplTest {

    @Mock
    private DividaRepository dividaRepository;

    @Mock
    private ParcelaRepository parcelaRepository;

    @InjectMocks
    private DividaServiceImpl dividaService;

    @Test
    void listarDividasDeveRetornarDividasDaLoja() {
        // ARRANGE
        Divida divida = criarDividaComParcela();

        when(dividaRepository.findByVenda_Loja_Id(2L))
                .thenReturn(List.of(divida));

        // ACT
        var resultado = dividaService.listarDividas(2L);

        // ASSERT
        assertEquals(1, resultado.size());
        assertEquals(divida.getId(), resultado.get(0).getDividaId());
        assertEquals(1, resultado.get(0).getParcelas().size());

        verify(dividaRepository).findByVenda_Loja_Id(2L);
    }

    @Test
    void buscarDividaDeveRetornarDividaExistente() {
        // ARRANGE
        Divida divida = criarDividaComParcela();

        when(dividaRepository.findById(1L))
                .thenReturn(Optional.of(divida));

        // ACT
        var resultado = dividaService.buscarDivida(1L);

        // ASSERT
        assertNotNull(resultado);
        assertEquals(1L, resultado.getDividaId());
        assertEquals(new BigDecimal("100.00"), resultado.getValorTotal());

        verify(dividaRepository).findById(1L);
    }

    @Test
    void buscarDividaInexistenteDeveLancarExcecao() {
        // ARRANGE
        when(dividaRepository.findById(99L))
                .thenReturn(Optional.empty());

        // ACT
        RuntimeException excecao = assertThrows(
                RuntimeException.class,
                () -> dividaService.buscarDivida(99L)
        );

        // ASSERT
        assertEquals("Dívida não encontrada.", excecao.getMessage());
    }

    @Test
    void pagarUltimaParcelaDeveQuitarDivida() {
        // ARRANGE
        Divida divida = criarDividaComParcela();
        Parcela parcela = divida.getParcelas().get(0);

        when(parcelaRepository.findById(1L))
                .thenReturn(Optional.of(parcela));

        // ACT
        dividaService.pagarParcela(1L);

        // ASSERT
        assertTrue(parcela.getPaga());
        assertEquals(StatusParcela.PAGA, parcela.getStatusParcela());
        assertNotNull(parcela.getDataPagamento());
        assertTrue(divida.getQuitada());

        verify(parcelaRepository).save(parcela);
        verify(dividaRepository).save(divida);
    }

    @Test
    void pagarParcelaJaPagaDeveLancarExcecao() {
        // ARRANGE
        Divida divida = criarDividaComParcela();
        Parcela parcela = divida.getParcelas().get(0);
        parcela.setPaga(true);
        parcela.setStatusParcela(StatusParcela.PAGA);

        when(parcelaRepository.findById(1L))
                .thenReturn(Optional.of(parcela));

        // ACT
        RuntimeException excecao = assertThrows(
                RuntimeException.class,
                () -> dividaService.pagarParcela(1L)
        );

        // ASSERT
        assertEquals("A parcela já está paga.", excecao.getMessage());
        verify(parcelaRepository, never()).save(any(Parcela.class));
        verify(dividaRepository, never()).save(any(Divida.class));
    }

    @Test
    void atualizarParcelasVencidasDeveMarcarParcelasComoAtrasadas() {
        // ARRANGE
        Divida divida = criarDividaComParcela();
        Parcela parcela = divida.getParcelas().get(0);
        parcela.setDataVencimento(LocalDate.now().minusDays(1));

        when(parcelaRepository.findByPagaFalseAndDataVencimentoBefore(LocalDate.now()))
                .thenReturn(new ArrayList<>(List.of(parcela)));

        // ACT
        dividaService.atualizarParcelasVencidas();

        // ASSERT
        assertFalse(parcela.getPaga());
        assertEquals(StatusParcela.ATRASADA, parcela.getStatusParcela());

        verify(parcelaRepository).saveAll(List.of(parcela));
    }

    private Divida criarDividaComParcela() {
        Loja loja = new Loja();
        loja.setId(2L);
        loja.setTipo(TipoLoja.VAREJO);

        Cliente cliente = new Cliente();
        cliente.setId(3L);
        cliente.setNome("Cliente Teste");

        Venda venda = new Venda();
        venda.setId(10L);
        venda.setLoja(loja);
        venda.setCliente(cliente);

        Divida divida = new Divida();
        divida.setId(1L);
        divida.setValorTotal(new BigDecimal("100.00"));
        divida.setQuantidadeParcelas(1);
        divida.setQuitada(false);
        divida.setVenda(venda);

        Parcela parcela = new Parcela();
        parcela.setId(1L);
        parcela.setNumero(1);
        parcela.setValor(new BigDecimal("100.00"));
        parcela.setDataVencimento(LocalDate.now().plusDays(1));
        parcela.setPaga(false);
        parcela.setStatusParcela(StatusParcela.PENDENTE);
        parcela.setDivida(divida);

        divida.setParcelas(new ArrayList<>(List.of(parcela)));

        return divida;
    }
}
