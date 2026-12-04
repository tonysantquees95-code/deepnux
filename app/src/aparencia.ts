// Estúdio e Cenas (lógica pura, testada em teste/aparencia.test.mjs): o que a pessoa escolheu e as cores que isso vira.
import type { IdApp } from "./janelas.ts";

export const CENAS = [{ id: "tudo", rotulo: "Tudo" }, { id: "programar", rotulo: "Programar" }, { id: "testar", rotulo: "Testar" }, { id: "foco", rotulo: "Foco" }] as const;
export type Cena = (typeof CENAS)[number]["id"];

export const TEMAS = {
  deepnux: { rotulo: "DeepNux", neon: "#29d8ff", magenta: "#3b82f6", claro: "#0369a1", ceu: ["#13233a", "#08384a"] },
  floresta: { rotulo: "Floresta", neon: "#3fd9a4", magenta: "#7fd0ff", claro: "#047857", ceu: ["#0f2e26", "#0a3a3a"] },
  meianoite: { rotulo: "Meia-noite", neon: "#8b95ff", magenta: "#c9d2ff", claro: "#4338ca", ceu: ["#1a1c40", "#252a55"] },
  brasa: { rotulo: "Brasa", neon: "#ff8a5e", magenta: "#ffc46b", claro: "#b93a0c", ceu: ["#34170f", "#3a2a0a"] },
} as const;
export type Tema = keyof typeof TEMAS;

const ESCOLHAS = {
  modo: ["escuro", "claro"], papel: ["banner", "liso"], cantos: ["retos", "padrao", "redondos"],
  barra: ["solida", "vidro"], icones: ["pequenos", "medios", "grandes"], pixo: ["completo", "compacto"],
} as const;
type Escolhas = { -readonly [K in keyof typeof ESCOLHAS]: (typeof ESCOLHAS)[K][number] };

export interface Aparencia extends Escolhas {
  cena: Cena;
  temas: Record<Cena, Tema>;
  /** apps na barra de baixo, por cena */
  favs: Record<Cena, IdApp[]>;
  nomes: boolean;
  pixoAnimado: boolean;
  leve: boolean;
}

const FORA_DA_BARRA: IdApp[] = ["ajustes", "estudio"];
const FAVS: Record<Cena, IdApp[]> = {
  tudo: ["inicio", "claude", "entrada", "laboratorio", "terminal", "android", "arquivos", "painel", "documentos", "vindex", "velox"],
  programar: ["inicio", "claude", "entrada", "laboratorio", "terminal", "arquivos", "painel", "velox"],
  testar: ["android", "painel", "arquivos", "terminal"],
  foco: ["terminal", "documentos"],
};

export const PADRAO: Aparencia = {
  cena: "tudo", temas: { tudo: "deepnux", programar: "deepnux", testar: "floresta", foco: "meianoite" }, favs: FAVS,
  modo: "escuro", papel: "banner", cantos: "padrao", barra: "vidro", icones: "medios", pixo: "completo",
  nomes: false, pixoAnimado: true, leve: false,
};

/** Lê o que estava guardado; qualquer valor estranho volta ao padrão. */
export function ler(texto: string | null, leveAntigo = false): Aparencia {
  let g: Record<string, unknown> = {};
  try { const x: unknown = JSON.parse(texto ?? ""); if (x && typeof x === "object") g = x as Record<string, unknown>; } catch { /* nada guardado */ }
  const um = <T>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
  const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
  const sim = (v: unknown, padrao: boolean): boolean => (typeof v === "boolean" ? v : padrao);
  const ids = CENAS.map((c) => c.id);
  const temas = Object.keys(TEMAS) as Tema[];
  return {
    cena: um(g.cena, ids, PADRAO.cena),
    temas: Object.fromEntries(ids.map((c) => [c, um(obj(g.temas)[c], temas, PADRAO.temas[c])])) as Record<Cena, Tema>,
    favs: Object.fromEntries(ids.map((c) => { const l = obj(g.favs)[c]; return [c, Array.isArray(l) ? FAVS.tudo.filter((a) => l.includes(a)) : FAVS[c]]; })) as Record<Cena, IdApp[]>,
    ...(Object.fromEntries(Object.entries(ESCOLHAS).map(([k, l]) => [k, um(g[k], l as readonly string[], PADRAO[k as keyof Escolhas])])) as Escolhas),
    nomes: sim(g.nomes, PADRAO.nomes), pixoAnimado: sim(g.pixoAnimado, PADRAO.pixoAnimado), leve: sim(g.leve, leveAntigo),
  };
}

/** Apps da barra: os da cena (que existem neste sistema) e, no fim, os abertos que não estão nela. */
export function naBarra(a: Aparencia, existentes: readonly IdApp[], abertos: readonly IdApp[]): IdApp[] {
  const fixos = a.favs[a.cena].filter((id) => existentes.includes(id));
  return [...fixos, ...existentes.filter((id) => !fixos.includes(id) && abertos.includes(id) && !FORA_DA_BARRA.includes(id))];
}
/** Atalhos da mesa: em "Tudo" são todos os apps; nas outras cenas, só os da cena. */
export const naMesa = (a: Aparencia, existentes: readonly IdApp[]): IdApp[] => (a.cena === "tudo" ? [...existentes] : a.favs[a.cena].filter((id) => existentes.includes(id)));
/** Marca ou desmarca um app na barra da cena atual (a ordem é sempre a mesma). */
export function alternarFav(a: Aparencia, id: IdApp): Aparencia {
  const l = a.favs[a.cena];
  const nova = l.includes(id) ? l.filter((x) => x !== id) : FAVS.tudo.filter((x) => x === id || l.includes(x));
  return { ...a, favs: { ...a.favs, [a.cena]: nova } };
}

const RAIOS: Record<Aparencia["cantos"], string[] | null> = { retos: ["0.2rem", "0.25rem", "0.375rem", "0.5rem"], padrao: null, redondos: ["0.75rem", "1.1rem", "1.5rem", "2rem"] };
const CLARO = { fundo: "#eef2f7", painel: "#ffffff", borda: "#c5d0de", texto: "#0f172a", suave: "#4a5872", ok: "#047857", aviso: "#a14d06", erro: "#be123c" };

/** Variáveis CSS que mudam; null = voltar ao valor do index.css. */
export function variaveis(a: Aparencia): Record<string, string | null> {
  const t = TEMAS[a.temas[a.cena]];
  const claro = a.modo === "claro";
  const r = RAIOS[a.cantos];
  return {
    "--color-neon": claro ? t.claro : t.neon,
    "--color-magenta": claro ? t.claro : t.magenta,
    "--ceu-1": claro ? `color-mix(in srgb, ${t.neon} 22%, ${CLARO.fundo})` : t.ceu[0],
    "--ceu-2": claro ? `color-mix(in srgb, ${t.magenta} 20%, ${CLARO.fundo})` : t.ceu[1],
    ...Object.fromEntries(Object.entries(CLARO).map(([k, v]) => [`--color-${k}`, claro ? v : null])),
    ...Object.fromEntries(["lg", "xl", "2xl", "3xl"].map((k, i) => [`--radius-${k}`, r ? r[i]! : null])),
  };
}
