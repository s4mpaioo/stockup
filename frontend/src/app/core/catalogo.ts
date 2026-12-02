/** Valores dos enums do backend (ModeloProduto, Ficha e Tamanho) com os textos da tela. */
export const MODELOS: [string, string][] = [
  ['RASTEIRINHA', 'Rasteirinha'],
  ['SAPATILHA', 'Sapatilha'],
  ['SALTO_BLOCO', 'Salto bloco'],
  ['SALTO_FINO', 'Salto fino'],
  ['INFANTIL', 'Infantil'],
  ['TENIS', 'Tênis'],
  ['BOTA', 'Bota'],
  ['CHINELO', 'Chinelo'],
  ['CROCS', 'Crocs'],
  ['PAPETE', 'Papete'],
  ['MULE', 'Mule'],
  ['MOCASSIM', 'Mocassim'],
];
export const FICHAS = ['F6', 'F8', 'F10', 'F12', 'F15', 'F18', 'F20', 'F24'];
export const TAMANHOS = Array.from({ length: 27 }, (_, i) => `N${18 + i}`);
/** Numeração mostrada ao editar o estoque: 33 ao 44. */
export const TAMANHOS_EDICAO = TAMANHOS.slice(15);
/** Padrão de referência e cor: maiúsculas e sem espaços sobrando. */
export const padronizar = (texto: string) => texto.trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR');
/** "F12" → 12 */
export const paresDaFicha = (ficha: string) => Number(ficha.slice(1));
