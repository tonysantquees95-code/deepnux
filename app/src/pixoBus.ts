// Ligação entre a ilha do Pixo e a janela Terminal. A ilha nunca abre o terminal por conta própria:
// ela entrega a linha; se o terminal estiver desligado, a janela Terminal conecta e então escreve.
import { ponte } from "./ponte";

let ligado: string | null = null;
let pendente: string | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export const labLigado = (): string | null => ligado;
export const temPendente = (): boolean => pendente !== null;
export function ouvirPixo(f: () => void): () => void { ouvintes.add(f); return () => { ouvintes.delete(f); }; }

export async function mandarAoTerminal(linha: string): Promise<"enviado" | "na-fila"> {
  if (ligado) { await ponte.terminalEscrever(`${linha}\r`); return "enviado"; }
  pendente = linha; avisar();
  return "na-fila";
}
export async function terminalLigou(lab: string): Promise<void> {
  ligado = lab;
  const linha = pendente; pendente = null; avisar();
  if (linha) await ponte.terminalEscrever(`${linha}\r`);
}
/** Terminal fechado ou que não conectou: o pedido guardado é descartado, nunca roda mais tarde sem a pessoa saber. */
export function terminalDesligou(): void { ligado = null; pendente = null; avisar(); }
