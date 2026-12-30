// As cópias dos projetos neste computador (só Linux) e o que dá para fazer com elas: baixar, atualizar e enviar.
import { useSyncExternalStore } from "react";
import { ponte } from "./ponte";
import { NO_LINUX } from "./sistema";
import type { Copia, Situacao } from "./forge";

interface Estado { copias: Copia[]; ocupados: Record<string, Situacao>; erro: string }
let atual: Estado = { copias: [], ocupados: {}, erro: "" };
const ouvintes = new Set<() => void>();
const por = (v: Partial<Estado>) => { atual = { ...atual, ...v }; ouvintes.forEach((f) => f()); };

export async function lerCopias(): Promise<void> {
  if (!NO_LINUX) return;
  try { por({ copias: await ponte.projetosCopias() }); } catch (e) { por({ erro: String(e) }); }
}
async function com(chave: string, s: Situacao, f: () => Promise<Copia>): Promise<Copia> {
  if (atual.ocupados[chave]) throw new Error("Já estou mexendo nesse projeto.");
  por({ ocupados: { ...atual.ocupados, [chave]: s }, erro: "" });
  try {
    const c = await f();
    por({ copias: [...atual.copias.filter((x) => x.pasta !== c.pasta), c] });
    return c;
  } finally { const { [chave]: _, ...resto } = atual.ocupados; por({ ocupados: resto }); }
}
export const baixar = (completo: string) => com(completo, "baixando", () => ponte.projetoBaixar(completo));
export const atualizar = (c: Copia) => com(c.origem || c.pasta, "atualizando", () => ponte.projetoAtualizar(c.pasta));
export const enviar = (c: Copia, recado: string, ramo: string) => com(c.origem || c.pasta, "enviando", () => ponte.projetoEnviar(c.pasta, recado, ramo));

let lidas = false;
const ouvir = (f: () => void) => { ouvintes.add(f); if (!lidas) { lidas = true; void lerCopias(); } return () => { ouvintes.delete(f); }; };
export const useCopias = (): Estado => useSyncExternalStore(ouvir, () => atual);
