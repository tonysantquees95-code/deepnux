// Meus apps (Linux): os apps da suíte, a versão publicada e o comando que instala (lógica pura, testada em teste/meusapps.test.mjs).
// As versões e os instaladores são os mesmos do Painel Dev: quem responde é o servidor da Vetorial.
import { SERVIDOR } from "./conta.ts";

export interface AppDoLinux { id: string; repo: string; pacote: string; texto: string }
/** `id` = nome no servidor (`/atualizacao?app=`); vazio = o servidor ainda não tem esse instalador, então vale a release pública. */
export const APPS_LINUX: AppDoLinux[] = [
  { id: "vindex-linux", repo: "vlop-clean", pacote: "vindex", texto: "Arquivos, PDF e limpeza" },
  { id: "", repo: "15-browser", pacote: "velox-windows", texto: "Navegador" },
  { id: "vibemusic-linux", repo: "vibemusic-hub", pacote: "vibemusic-hub", texto: "Música num lugar só" },
  { id: "marvin-linux", repo: "marvin", pacote: "marvin", texto: "Assistente pessoal" },
  { id: "wittly-linux", repo: "wittly", pacote: "wittly", texto: "Barra e personalização do computador" },
  { id: "mudanux-linux", repo: "mudanux", pacote: "mudanux", texto: "Mudança do Windows para o Linux" },
  { id: "longboard-linux", repo: "longboard-serra", pacote: "longboard-serra", texto: "Jogo de longboard" },
];
export interface Publicada { versao: string; url: string; sha256: string; tamanho: number }

const SHA = /^[0-9a-f]{64}$/;
/** "pc-1.41", "v0.3.0" e "linux-1.11" viram só os números. */
export const numeros = (v: string): string => /\d+(?:\.\d+)*/.exec(v)?.[0] ?? "";
/** Maior que 0 quando `a` é mais nova. "1.41" e "1.41.0" são iguais. */
export function comparar(a: string, b: string): number {
  const x = numeros(a).split(".").map(Number), y = numeros(b).split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; }
  return 0;
}
export type Estado = "instalar" | "atualizar" | "abrir";
export const estadoDoApp = (instalada: string | undefined, publicada: Publicada | null): Estado => (!instalada ? "instalar" : publicada && comparar(publicada.versao, instalada) > 0 ? "atualizar" : "abrir");

/** Resposta do servidor. Sem o código do arquivo (SHA-256) não há instalação. O endereço é sempre o do servidor: o link direto dos apps privados vence em minutos. */
export function doServidor(app: { id: string }, d: unknown): Publicada | null {
  const o = d as { tag?: unknown; sha256?: unknown; tamanho?: unknown } | null;
  const versao = typeof o?.tag === "string" ? numeros(o.tag) : "";
  if (!versao || typeof o?.sha256 !== "string" || !SHA.test(o.sha256)) return null;
  return { versao, sha256: o.sha256, tamanho: Number(o.tamanho) || 0, url: `${SERVIDOR}/atualizacao?app=${app.id}&baixar=1` };
}
/** Releases públicas do GitHub: a mais nova com etiqueta "linux-1.N", um .deb do próprio repositório e o SHA-256. */
export function daRelease(app: AppDoLinux, d: unknown): Publicada | null {
  if (!Array.isArray(d)) return null;
  let melhor: Publicada | null = null;
  for (const r of d as { tag_name?: unknown; draft?: unknown; prerelease?: unknown; assets?: unknown }[]) {
    if (!r || r.draft === true || r.prerelease === true || typeof r.tag_name !== "string" || !/^linux-1\.\d{1,6}$/.test(r.tag_name) || !Array.isArray(r.assets)) continue;
    for (const a of r.assets as { name?: unknown; browser_download_url?: unknown; digest?: unknown; size?: unknown }[]) {
      const url = String(a?.browser_download_url ?? ""), sha256 = String(a?.digest ?? "").replace(/^sha256:/, "");
      if (!new RegExp(`^https://github\\.com/tonysantquees95-code/${app.repo}/releases/download/${r.tag_name.replace(".", "\\.")}/[A-Za-z0-9._-]+\\.deb$`).test(url) || !SHA.test(sha256)) continue;
      const p = { versao: numeros(r.tag_name), url, sha256, tamanho: Number(a.size) || 0 };
      if (!melhor || comparar(p.versao, melhor.versao) > 0) melhor = p;
    }
  }
  return melhor;
}
/**
 * Texto fixo, só com o endereço e o código já conferidos: baixa numa pasta provisória, confere o SHA-256 e só então
 * instala. A senha quem pede é o próprio sudo, no Terminal.
 */
export function comandoDeInstalar(p: Publicada): string {
  if (!/^https:\/\/[A-Za-z0-9./_?=&-]+$/.test(p.url) || !SHA.test(p.sha256)) throw new Error("Instalador inválido");
  return `d=$(mktemp -d) && chmod 755 "$d" && wget -O "$d/app.deb" '${p.url}' && echo "${p.sha256}  $d/app.deb" | sha256sum -c - && sudo apt install "$d/app.deb"; rm -rf "$d"`;
}

/** Demonstração (Visualizador): localStorage "vynx.demo.versoes" = {repositório: resposta do servidor}. */
function demo(): Record<string, unknown> | null {
  try { if ("__TAURI_INTERNALS__" in window) return null; return JSON.parse(localStorage.getItem("vynx.demo.versoes") ?? "null") as Record<string, unknown> | null; } catch { return null; }
}
/** A versão mais nova de um instalador, pelo nome que ele tem no servidor. */
export async function procurarNoServidor(id: string, repo = ""): Promise<Publicada | null> {
  const d0 = demo();
  if (d0) return doServidor({ id }, d0[repo] ?? d0[id] ?? null);
  const r = await fetch(`${SERVIDOR}/atualizacao?app=${id}`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Sem resposta (${r.status})`);
  return doServidor({ id }, await r.json());
}
const guardadas = new Map<string, { p: Publicada | null; ate: number }>();
export async function procurar(app: AppDoLinux, agora = false): Promise<Publicada | null> {
  const g = guardadas.get(app.repo);
  if (g && !agora && g.ate > Date.now()) return g.p;
  let p: Publicada | null;
  if (app.id || demo()) p = await procurarNoServidor(app.id, app.repo);
  else {
    const r = await fetch(`https://api.github.com/repos/tonysantquees95-code/${app.repo}/releases?per_page=60`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Sem resposta (${r.status})`);
    p = daRelease(app, await r.json());
  }
  guardadas.set(app.repo, { p, ate: Date.now() + 600_000 });
  return p;
}
