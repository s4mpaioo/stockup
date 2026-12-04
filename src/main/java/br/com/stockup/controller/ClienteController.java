package br.com.stockup.controller;

import br.com.stockup.dto.request.CadastroClienteDTO;
import br.com.stockup.dto.request.EditarClienteDTO;
import br.com.stockup.dto.response.ClienteResponseDTO;
import br.com.stockup.service.ClienteService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/clientes")
public class ClienteController {
    private final ClienteService clienteService;

    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @PostMapping("/cadastro")
    public ResponseEntity<Void> cadastrarCliente(@Valid @RequestBody CadastroClienteDTO cadastroClienteDTO) {
        clienteService.cadastrarCliente(cadastroClienteDTO);
        return ResponseEntity.ok().build();
    }

    @GetMapping
    public List<ClienteResponseDTO> listarClientes(@RequestParam Long lojaId) {
        return clienteService.listarClientes(lojaId);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> editarCliente(@PathVariable Long id, @Valid @RequestBody EditarClienteDTO editarClienteDTO) {
        clienteService.editarCliente(id, editarClienteDTO);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluirCliente(@PathVariable Long id) {
        clienteService.excluirCliente(id);
        return ResponseEntity.ok().build();
    }
}
