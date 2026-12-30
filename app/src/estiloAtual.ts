// Guarda a aparência, aplica as cores na página e avisa as telas quando ela muda.
import { useSyncExternalStore } from "react";
import { ler, variaveis, type Aparencia } from "./aparencia";

const CHAVE = "vynx.aparencia";
const guardado = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const FRACO = typeof navigator !== "undefined" && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
let atual: Aparencia = ler(guardado(CHAVE), guardado("vynx.leve") === "1", FRACO);
const ouvintes = new Set<() => void>();

export function aplicar(): void {
  const raiz = document.documentElement;
  for (const [k, v] of Object.entries(variaveis(atual))) { if (v === null) raiz.style.removeProperty(k); else raiz.style.setProperty(k, v); }
  raiz.classList.toggle("claro", atual.modo === "claro");
  raiz.classList.toggle("leve", atual.leve);
}
export function mudar(f: (a: Aparencia) => Aparencia): void {
  atual = f(atual);
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem guardar */ }
  aplicar(); ouvintes.forEach((o) => o());
}
const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const useAparencia = (): Aparencia => useSyncExternalStore(ouvir, () => atual);

// qual aba do Estúdio abrir (o menu escolhe antes de abrir a janela)
export type AbaDoEstudio = "temas" | "cenas" | "barra" | "pixo" | "papel" | "cantos" | "desempenho";
let aba: AbaDoEstudio = "temas";
export function irParaAba(a: AbaDoEstudio): void { aba = a; ouvintes.forEach((o) => o()); }
export const useAba = (): AbaDoEstudio => useSyncExternalStore(ouvir, () => aba);
