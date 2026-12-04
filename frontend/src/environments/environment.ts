/**
 * Configuração do front-end.
 * Em desenvolvimento, `/api` é redirecionado pelo proxy (proxy.conf.json)
 * para o Spring Boot em http://localhost:8080 — assim não há problema de CORS.
 */
export const environment = {
  apiUrl: '/api',
  /** Criar, quitar e renegociar dívida e desfazer pagamento. */
  acoesNovasDeDivida: true,
  /** Nome da loja, limite de estoque baixo e troca de senha: ligar quando o backend tiver essas ações. */
  recursosDaConta: false,
};
