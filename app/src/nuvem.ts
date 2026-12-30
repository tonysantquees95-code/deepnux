// O que vem da nuvem para a mesa, a ilha e a janela Projetos: uma leitura só, dividida entre todas as telas.
// Demonstração (navegador e teste visual): localStorage "vynx.demo.nuvem" = {repos, itens}, no formato do servidor.
import { useSyncExternalStore } from "react";
import { SERVIDOR, sessaoGuardada } from "./conta";
import { lerBuilds, lerProjetos, type Build, type Projeto } from "./forge";
import { listar, MUDOU, type ItemEntrada } from "./entrada";
import { NO_LINUX } from "./sistema";

export interface Nuvem { projetos: Projeto[] | null; builds: Build[] | null; erro: string; lendo: boolean; chegou: ItemEntrada[]; parte: number }
const VAZIA: Nuvem = { projetos: null, builds: null, erro: "", lendo: false, chegou: [], parte: 0 };
let atual = VAZIA;
const ouvintes = new Set<() => void>();
const por = (v: Partial<Nuvem>) => { atual = { ...atual, ...v }; ouvintes.forEach((f) => f()); };

function demo(): unknown {
  try { if ("__TAURI_INTERNALS__" in window) return null; return JSON.parse(localStorage.getItem("vynx.demo.nuvem") ?? "null"); } catch { return null; }
}
async function pedir(caminho: string): Promise<unknown> {
  const s = sessaoGuardada();
  if (!s) throw new Error("Entre com o seu Vetorial ID para ver os projetos.");
  let r: Response;
  try { r = await fetch(`${SERVIDOR}${caminho}`, { headers: { authorization: `Bearer ${s.token}` }, signal: AbortSignal.timeout(40000) }); }
  catch { throw new Error("Sem conexão com o servidor. Confira a internet."); }
  const d = (await r.json().catch(() => ({}))) as { error?: unknown; codigo?: unknown };
  if (r.ok) return d;
  if (d.codigo === "github_nao_conectado") throw new Error("Esta conta ainda não tem um GitHub ligado ao Painel Dev.");
  throw new Error(typeof d.error === "string" && d.error ? d.error.slice(0, 200) : `O servidor respondeu com erro (${r.status}).`);
}

/** `agora` pede ao servidor uma leitura nova do GitHub; sem isso vale a dos últimos minutos. */
export async function recarregar(agora = false): Promise<void> {
  if (atual.lendo) return;
  por({ lendo: true });
  const q = agora ? "?atualizar=1" : "";
  try {
    const d = demo();
    const projetos = lerProjetos(d ?? (await pedir(`/id/forge/repos${q}`)));
    por({ projetos, erro: "" });
    por({ builds: lerBuilds(d ?? (await pedir(`/id/forge/atencao${q}`))) });
  } catch (e) { por({ erro: e instanceof Error ? e.message : String(e) }); }
  por({ lendo: false });
}
const olharCaixa = () => { if (NO_LINUX && document.visibilityState === "visible") void listar().then((c) => por({ chegou: c.itens, parte: c.parte })).catch(() => { if (atual.chegou.length) por({ chegou: [] }); }); };

let parar: (() => void) | null = null;
function ligar(): () => void {
  const ler = () => { if (document.visibilityState === "visible") void recarregar(); };
  ler(); olharCaixa();
  const a = window.setInterval(ler, 300_000), b = window.setInterval(olharCaixa, 60_000);
  window.addEventListener(MUDOU, olharCaixa);
  return () => { window.clearInterval(a); window.clearInterval(b); window.removeEventListener(MUDOU, olharCaixa); atual = VAZIA; };
}
function ouvir(f: () => void): () => void {
  ouvintes.add(f);
  parar ??= ligar();
  // ao sair da conta ninguém mais ouve: para de ler e esquece o que era daquela conta
  return () => { ouvintes.delete(f); if (!ouvintes.size) { parar?.(); parar = null; } };
}
export const useNuvem = (): Nuvem => useSyncExternalStore(ouvir, () => atual);
