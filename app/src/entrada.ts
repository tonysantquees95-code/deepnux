// Caixa de entrada: o que o celular mandou fica no servidor até este computador baixar.
// O servidor (vetorial-servidor, servidor/src/entrada/) só atende a conta do administrador.
// Demonstração (navegador e teste visual): localStorage "vynx.demo.entrada" = lista de itens com "texto".
import { SERVIDOR, sessaoGuardada } from "./conta.ts";

export type TipoEntrada = "texto" | "link" | "arquivo";
export interface ItemEntrada { id: string; nome: string; tipo: TipoEntrada; bytes: number; criado: number; texto?: string }
export interface Caixa { itens: ItemEntrada[]; usado: number; cota: number; parte: number }

const COTA = 100 * 1024 ** 2;
const PARTE = 1024 ** 2;
/** A janela avisa o Pixo quando a caixa muda. */
export const MUDOU = "vynx:entrada";
export const MAX_ARQUIVO = 25 * 1024 ** 2;

export function tamanho(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 ** 2).toFixed(1).replace(".", ",").replace(",0", "")} MB`;
}

/** Só entra na lista o que tem o formato esperado: o nome vem de fora e vira nome de arquivo. */
export function lerItens(l: unknown): ItemEntrada[] {
  if (!Array.isArray(l)) return [];
  return l.filter((i): i is ItemEntrada => !!i && /^[a-z0-9]{1,32}$/.test(i.id) && typeof i.nome === "string" && ["texto", "link", "arquivo"].includes(i.tipo)
    && Number.isInteger(i.bytes) && i.bytes > 0 && i.bytes <= MAX_ARQUIVO && Number.isFinite(i.criado));
}

const demo = (): ItemEntrada[] | null => {
  try {
    if (typeof window === "undefined" || "__TAURI_INTERNALS__" in window) return null;
    return lerItens(JSON.parse(localStorage.getItem("vynx.demo.entrada") ?? "[]"));
  } catch { return []; }
};

async function chamar(metodo: string, caminho: string): Promise<Response> {
  const s = sessaoGuardada();
  if (!s) throw new Error("Entre com o seu Vetorial ID para usar a Caixa de entrada.");
  let r: Response;
  try {
    r = await fetch(`${SERVIDOR}${caminho}`, { method: metodo, headers: { authorization: `Bearer ${s.token}` }, signal: AbortSignal.timeout(60000) });
  } catch { throw new Error("Sem conexão com o servidor. Confira a internet."); }
  if (r.status === 404 && caminho === "/entrada") throw new Error("A Caixa de entrada ainda não está ligada no servidor.");
  if (!r.ok) {
    const d = (await r.json().catch(() => ({}))) as { error?: unknown };
    throw new Error(typeof d.error === "string" && d.error ? d.error : `Erro ${r.status}`);
  }
  return r;
}

export async function listar(): Promise<Caixa> {
  const d = demo();
  if (d) return { itens: d, usado: d.reduce((a, i) => a + i.bytes, 0), cota: COTA, parte: PARTE };
  const r = (await (await chamar("GET", "/entrada")).json()) as Partial<Caixa>;
  return { itens: lerItens(r.itens), usado: Number(r.usado) || 0, cota: Number(r.cota) || COTA, parte: Number(r.parte) || PARTE };
}

/** Baixa todas as partes e confere o tamanho: arquivo pela metade nunca é salvo. */
export async function baixar(item: ItemEntrada, parte: number): Promise<Uint8Array> {
  if (demo()) return new TextEncoder().encode(item.texto ?? "demonstração");
  const tudo = new Uint8Array(item.bytes);
  let pos = 0;
  for (let n = 1; pos < item.bytes && n <= Math.ceil(item.bytes / parte); n++) {
    const b = new Uint8Array(await (await chamar("GET", `/entrada/itens/${item.id}/parte/${n}`)).arrayBuffer());
    if (pos + b.length > item.bytes) break;
    tudo.set(b, pos);
    pos += b.length;
  }
  if (pos !== item.bytes) throw new Error("O download veio incompleto. Tente de novo.");
  return tudo;
}

export async function apagar(id: string): Promise<void> {
  const d = demo();
  if (d) { localStorage.setItem("vynx.demo.entrada", JSON.stringify(d.filter((i) => i.id !== id))); return; }
  await chamar("DELETE", `/entrada/itens/${id}`);
}
