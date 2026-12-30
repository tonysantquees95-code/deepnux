// Projetos e builds do GitHub vindos do servidor do Painel Dev (lógica pura, testada em teste/forge.test.mjs).
// O servidor lê o GitHub e devolve só estes dados, com o Vetorial ID da pessoa. O token do GitHub nunca chega aqui:
// só os campos abaixo passam, e nada com cara de token é aceito.
import type { EstadoDaRodada } from "./github.ts";

export interface Projeto { nome: string; completo: string; privado: boolean; quando: string; descricao: string }
export type EstadoDoBuild = EstadoDaRodada;
export interface Build { repo: string; estado: EstadoDoBuild; quando: string; link: string; texto: string }

const REPO = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_][A-Za-z0-9._-]{0,79}$/;
export const repoValido = (r: unknown): r is string => typeof r === "string" && REPO.test(r);
const texto = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const objetos = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : []);

/** Resposta de /id/forge/repos: os mais mexidos primeiro; arquivado fica de fora. */
export function lerProjetos(d: unknown): Projeto[] {
  return objetos((d as { repos?: unknown } | null)?.repos).filter((r) => repoValido(r.completo) && r.arquivado !== true)
    .map((r) => ({ nome: (r.completo as string).split("/")[1]!, completo: r.completo as string, privado: r.privado === true, quando: texto(r.enviadoEm, 40), descricao: texto(r.descricao, 140) }))
    .sort((a, b) => (Date.parse(b.quando) || 0) - (Date.parse(a.quando) || 0));
}

const ESTADOS: Record<string, EstadoDoBuild> = { verde: "ok", neutro: "ok", falhou: "falhou", rodando: "rodando", cancelado: "cancelado" };
/** Resposta de /id/forge/atencao: o último build de cada projeto recente. Quebrado vem primeiro, depois o que está rodando. */
export function lerBuilds(d: unknown): Build[] {
  const ordem: Record<EstadoDoBuild, number> = { falhou: 0, rodando: 1, ok: 2, cancelado: 3 };
  return objetos((d as { itens?: unknown } | null)?.itens).flatMap((i) => {
    const b = i.build as Record<string, unknown> | null;
    const estado = b && typeof b === "object" && typeof b.estado === "string" ? ESTADOS[b.estado] : undefined;
    if (!b || !estado || !repoValido(i.repo)) return [];
    const link = typeof b.url === "string" && b.url.startsWith("https://github.com/") ? b.url : "";
    return [{ repo: i.repo, estado, quando: texto(b.atualizadoEm, 40), link, texto: texto(b.mensagem, 90) || texto(b.nome, 90) }];
  }).sort((a, b) => ordem[a.estado] - ordem[b.estado] || (Date.parse(b.quando) || 0) - (Date.parse(a.quando) || 0));
}

/** Uma cópia que existe em ~/vetorial neste computador (só Linux). */
export interface Copia { pasta: string; origem: string; ramo: string; mudados: number; a_enviar: number; atras: number }
export type Situacao = "baixando" | "enviando" | "atualizando";
export interface Linha { completo: string; nome: string; quando: string; privado: boolean; copia: Copia | null }

/** Junta o GitHub com as cópias daqui: uma linha por projeto. Cópia sem par no GitHub só aparece em "No computador". */
export function juntar(projetos: readonly Projeto[], copias: readonly Copia[]): Linha[] {
  const par = (completo: string) => copias.find((c) => c.origem.toLowerCase() === completo.toLowerCase()) ?? null;
  const doGithub = projetos.map((p) => ({ completo: p.completo, nome: p.nome, quando: p.quando, privado: p.privado, copia: par(p.completo) }));
  const soltas = copias.filter((c) => !projetos.some((p) => p.completo.toLowerCase() === c.origem.toLowerCase())).map((c) => ({ completo: c.origem, nome: c.pasta, quando: "", privado: false, copia: c }));
  return [...doGithub, ...soltas];
}
export const faltaEnviar = (c: Copia): boolean => c.mudados > 0 || c.a_enviar > 0;
/** O que dizer da cópia, em uma frase. */
export function frase(c: Copia): string {
  if (c.mudados) return c.mudados === 1 ? "1 arquivo para enviar" : `${c.mudados} arquivos para enviar`;
  if (c.a_enviar) return "Mudanças gravadas, falta enviar";
  if (c.atras) return "O GitHub tem coisa mais nova";
  return "Cópia no computador em dia";
}
