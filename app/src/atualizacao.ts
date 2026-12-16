// Atualização do DeepNux: pergunta ao servidor da Vetorial qual é a versão mais nova e compara com a instalada.
import { SERVIDOR, plataforma } from "./conta.ts";

export const BUILD: number = (() => {
  const n = Number((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_BUILD);
  return Number.isInteger(n) && n > 0 ? n : 0;
})();

export interface InfoVersao { numero: number; notas: string; url: string; tamanho: number; sha256: string }
export const haNovaVersao = (instalada: number, nova: number | undefined | null): boolean => instalada > 0 && !!nova && nova > instalada;

/** Só a release oficial do DeepNux (repositório novo ou antigo, na transição), com SHA-256 obrigatório. */
export function versaoValida(d: unknown): InfoVersao | null {
  if (!d || typeof d !== "object") return null;
  const o = d as Record<string, unknown>;
  if (typeof o.numero !== "number" || !Number.isInteger(o.numero)) return null;
  if (typeof o.sha256 !== "string" || !/^[0-9a-f]{64}$/i.test(o.sha256)) return null;
  if (typeof o.url !== "string") return null;
  let u: URL;
  try { u = new URL(o.url); } catch { return null; }
  const partes = u.pathname.split("/").filter(Boolean);
  const [dono, repo, releases, download, tag, arquivo] = partes;
  if (u.protocol !== "https:" || u.hostname !== "github.com" || u.username || u.password || u.port || u.search || u.hash) return null;
  if (partes.length !== 6 || dono !== "tonysantquees95-code" || !["deepnux", "vynx"].includes((repo ?? "").toLowerCase())) return null;
  if (releases !== "releases" || download !== "download" || !tag) return null;
  if (!["vynxsetup.exe", "deepnuxsetup.exe"].includes((arquivo ?? "").toLowerCase())) return null;
  return { numero: o.numero, notas: String(o.notas ?? "").slice(0, 300), url: o.url, tamanho: Number(o.tamanho) || 0, sha256: o.sha256.toLowerCase() };
}

export async function procurarVersao(): Promise<InfoVersao | null> {
  if (plataforma() !== "windows") return null;
  const r = await fetch(`${SERVIDOR}/atualizacao?app=vynx-windows`, { cache: "no-store" });
  if (!r.ok) return null;
  return versaoValida(await r.json());
}

/** Endereço que baixa a versão nova (o servidor leva até o arquivo no GitHub). */
export const enderecoDoDownload = (): string => `${SERVIDOR}/atualizacao?app=vynx-windows&baixar=1`;

/** No Linux o instalador é o .deb da última release do GitHub; a tag é 1.<número do build>. */
export function versaoDoLinux(d: unknown): number | null {
  if (!d || typeof d !== "object") return null;
  const o = d as { tag_name?: unknown; draft?: unknown; prerelease?: unknown; assets?: unknown };
  if (o.draft === true || o.prerelease === true || typeof o.tag_name !== "string") return null;
  if (!Array.isArray(o.assets) || !o.assets.some((a: { name?: unknown } | null) => a?.name === "VynxOS.deb")) return null;
  const m = /^1\.(\d{1,6})$/.exec(o.tag_name);
  return m ? Number(m[1]) : null;
}

export async function procurarVersaoNoLinux(): Promise<number | null> {
  const r = await fetch("https://api.github.com/repos/tonysantquees95-code/deepnux/releases/latest", { cache: "no-store", headers: { Accept: "application/vnd.github+json" } });
  if (!r.ok) return null;
  return versaoDoLinux(await r.json());
}
