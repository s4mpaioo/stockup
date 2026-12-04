import { HttpErrorResponse } from '@angular/common/http';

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
    }
  }

  if (erro.status === 429) return 'Muitas tentativas. Aguarde um instante e tente novamente.';
  if (erro.status >= 500 && erro.status !== 500) return 'O servidor está indisponível no momento. Tente novamente em instantes.';
  return padrao;
}
