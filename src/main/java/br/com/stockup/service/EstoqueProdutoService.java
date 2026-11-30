package br.com.stockup.service;

import br.com.stockup.dto.request.CadastroEstoqueAtacadoDTO;
import br.com.stockup.dto.request.CadastroEstoqueVarejoDTO;
import br.com.stockup.dto.request.EditarEstoqueDTO;
import br.com.stockup.dto.response.EstoqueProdutoResponseDTO;

import java.util.List;

public interface EstoqueProdutoService {

    void cadastrarAtacado(CadastroEstoqueAtacadoDTO cadastroEstoqueAtacadoDTO);

    void cadastrarVarejo(CadastroEstoqueVarejoDTO cadastroEstoqueVarejoDTO);

    void editarAtacado(EditarEstoqueDTO editarEstoqueDTO);

    void editarVarejo(EditarEstoqueDTO editarEstoqueDTO);

    List<EstoqueProdutoResponseDTO> buscarPorProduto(Long produtoId);
}