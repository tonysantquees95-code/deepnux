// Ligação entre as telas e a janela Terminal. Ninguém abre o terminal por conta própria: a linha é entregue aqui;
// se é para uma aba nova (ou se nenhuma está ligada), a janela Terminal abre a aba, conecta e então escreve.
import { ponte } from "./ponte";

export interface PedidoDeAba { linha: string; titulo: string; projeto: string }
let aba: number | null = null;
let lab: string | null = null;
let fila: PedidoDeAba[] = [];
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export const labLigado = (): string | null => lab;
export const temPendente = (): boolean => fila.length > 0;
export function ouvirPixo(f: () => void): () => void { ouvintes.add(f); return () => { ouvintes.delete(f); }; }

/** Sem `abaNova` a linha vai para a aba que a pessoa está vendo. */
export async function mandarAoTerminal(linha: string, abaNova?: { titulo: string; projeto?: string }): Promise<"enviado" | "na-fila"> {
  if (!abaNova && aba !== null) { await ponte.terminalEscrever(aba, `${linha}\r`); return "enviado"; }
  fila = [...fila, { linha, titulo: abaNova?.titulo ?? "", projeto: abaNova?.projeto ?? "" }];
  avisar();
  return "na-fila";
}
/** A janela Terminal pega os pedidos: o que não conectar é descartado, nunca roda mais tarde sem a pessoa saber. */
export function pegarFila(): PedidoDeAba[] { const f = fila; fila = []; return f; }
/** Qual aba está ligada e à vista (null = nenhuma). */
export function abaAVista(qual: number | null, laboratorio: string | null): void { aba = qual; lab = qual === null ? null : laboratorio; avisar(); }
