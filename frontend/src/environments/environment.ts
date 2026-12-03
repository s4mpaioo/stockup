/**
 * Configuração do front-end.
 * Em desenvolvimento, `/api` é redirecionado pelo proxy (proxy.conf.json)
 * para o Spring Boot em http://localhost:8080 — assim não há problema de CORS.
 */
export const environment = {
  apiUrl: '/api',
  /** Criar e quitar dívida e desfazer pagamento: ligar quando o backend tiver essas ações. */
  acoesNovasDeDivida: false,
};
