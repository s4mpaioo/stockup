package br.com.stockup.service.impl;

import br.com.stockup.dto.request.CadastroClienteDTO;
import br.com.stockup.dto.request.EditarClienteDTO;
import br.com.stockup.dto.response.ClienteResponseDTO;
import br.com.stockup.exception.RegraDeNegocioException;
import br.com.stockup.model.Cliente;
import br.com.stockup.model.Loja;
import br.com.stockup.repository.ClienteRepository;
import br.com.stockup.repository.LojaRepository;
import br.com.stockup.service.ClienteService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ClienteServiceImpl implements ClienteService {
    private final ClienteRepository clienteRepository;
    private final LojaRepository lojaRepository;

    public ClienteServiceImpl(ClienteRepository clienteRepository, LojaRepository lojaRepository) {
        this.clienteRepository = clienteRepository;
        this.lojaRepository = lojaRepository;
    }

    @Override
    public void cadastrarCliente(CadastroClienteDTO cadastroClienteDTO) {
        Loja loja = lojaRepository.findById(cadastroClienteDTO.getLojaId()).orElseThrow(() -> new RegraDeNegocioException("Loja não encontrada."));

        Cliente cliente = new Cliente();
        cliente.setNome(cadastroClienteDTO.getNome());
        cliente.setEmail(cadastroClienteDTO.getEmail());
        cliente.setTelefone(cadastroClienteDTO.getTelefone());
        cliente.setLoja(loja);

        clienteRepository.save(cliente);
    }

    @Override
    public List<ClienteResponseDTO> listarClientes(Long lojaId) {
        lojaRepository.findById(lojaId)
                .orElseThrow(() -> new RegraDeNegocioException("Loja não encontrada."));

        return clienteRepository.findByLojaIdAndExcluidoFalse(lojaId)
                .stream()
                .map(ClienteResponseDTO::new)
                .toList();
    }

    @Override
    public void editarCliente(Long id, EditarClienteDTO editarClienteDTO) {
        Cliente cliente = clienteRepository.findByIdAndExcluidoFalse(id)
                .orElseThrow(() -> new RegraDeNegocioException("Cliente não encontrado."));

        cliente.setNome(editarClienteDTO.getNome());
        cliente.setEmail(editarClienteDTO.getEmail());
        cliente.setTelefone(editarClienteDTO.getTelefone());

        clienteRepository.save(cliente);
    }

    @Override
    public void excluirCliente(Long id) {
        Cliente cliente = clienteRepository.findByIdAndExcluidoFalse(id)
                .orElseThrow(() -> new RegraDeNegocioException("Cliente não encontrado."));

        cliente.setExcluido(true);

        clienteRepository.save(cliente);
    }
}
