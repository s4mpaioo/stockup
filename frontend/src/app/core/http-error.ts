import { HttpErrorResponse } from '@angular/common/http';

/**
 * Converte um erro HTTP em uma mensagem para o usuário.
 *
 * O backend ainda lança RuntimeException sem @RestControllerAdvice, então o
 * Spring costuma responder 500 sem a mensagem original. Por isso:
 * 1) usamos a mensagem do backend quando ela vier;
 * 2) caso contrário, usamos uma mensagem por status, com um texto padrão
 *    específico de cada tela (`padrao`).
 */
export function mensagemDeErro(erro: unknown, padrao: string): string {
  if (!(erro instanceof HttpErrorResponse)) return padrao;

  if (erro.status === 0) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
  }

  const corpo = erro.error;
  if (typeof corpo === 'string' && corpo.trim() && !corpo.trim().startsWith('<') && !corpo.trim().startsWith('{')) {
    return corpo.trim();
  }
  if (corpo && typeof corpo === 'object') {
    const msg = (corpo as { message?: unknown; mensagem?: unknown }).mensagem ?? (corpo as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim() && msg !== 'No message available') return msg.trim();
  }
  if (typeof corpo === 'string') {
    try {
      const json = JSON.parse(corpo) as { message?: string; mensagem?: string };
      const msg = json.mensagem ?? json.message;
      if (msg && msg !== 'No message available') return msg;
    } catch {
      /* não era JSON */
    }
  }

  if (erro.status === 429) return 'Muitas tentativas. Aguarde um instante e tente novamente.';
  if (erro.status >= 500 && erro.status !== 500) return 'O servidor está indisponível no momento. Tente novamente em instantes.';
  return padrao;
}
