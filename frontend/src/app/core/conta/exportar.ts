/** Gera um CSV que o Excel em português abre certo (separador ";" e acentos). */
export function baixarCsv(nomeArquivo: string, cabecalho: string[], linhas: (string | number | null)[][]): void {
  const celula = (v: string | number | null) => {
    const t = v === null ? '' : typeof v === 'number' ? v.toLocaleString('pt-BR') : v;
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const texto = [cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n');
  const arquivo = new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(arquivo);
  link.download = nomeArquivo;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
