// Estúdio e Cenas (lógica pura, testada em teste/aparencia.test.mjs): o que a pessoa escolheu e as cores que isso vira.
import type { IdApp } from "./janelas.ts";

export const CENAS = [{ id: "tudo", rotulo: "Tudo" }, { id: "programar", rotulo: "Programar" }, { id: "testar", rotulo: "Testar" }, { id: "foco", rotulo: "Foco" }] as const;
export type Cena = (typeof CENAS)[number]["id"];

export const TEMAS = {
  deepnux: { rotulo: "DeepNux", neon: "#29d8ff", magenta: "#3b82f6", claro: "#04607d", ceu: ["#1b4560", "#0a1b2a"] },
  floresta: { rotulo: "Floresta", neon: "#4fe3ab", magenta: "#7fd0ff", claro: "#05704a", ceu: ["#164a3a", "#0a2219"] },
  meianoite: { rotulo: "Meia-noite", neon: "#9aa3ff", magenta: "#c9d2ff", claro: "#4338ca", ceu: ["#2c2f6b", "#12132f"] },
  brasa: { rotulo: "Brasa", neon: "#ff9166", magenta: "#ffc46b", claro: "#b03a10", ceu: ["#5a2617", "#210e0a"] },
  vinho: { rotulo: "Vinho", neon: "#ff7fa8", magenta: "#ffb3c9", claro: "#a81a50", ceu: ["#521a33", "#200a14"] },
  cobre: { rotulo: "Cobre", neon: "#f0b45f", magenta: "#ffd9a0", claro: "#8a5204", ceu: ["#4a3417", "#1d140a"] },
  aco: { rotulo: "Aço", neon: "#c3d2e2", magenta: "#8fb0d0", claro: "#33475b", ceu: ["#34424f", "#141b22"] },
} as const;
export type Tema = keyof typeof TEMAS;

const ESCOLHAS = {
  modo: ["escuro", "claro"], papel: ["nucleo", "camadas", "colmeia", "horizonte", "liso"], cantos: ["retos", "padrao", "redondos"],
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
  /** 2 = já recebeu os apps novos da barra (Projetos, Muse, Meus apps, Estúdio e Ajustes); 3 = Documentos virou o Vlop Clean */
  versao: 3;
}

const FAVS: Record<Cena, IdApp[]> = {
  tudo: ["inicio", "projetos", "claude", "muse", "terminal", "meusapps", "laboratorio", "android", "arquivos", "painel", "entrada", "vindex", "velox", "estudio", "ajustes"],
  programar: ["inicio", "projetos", "claude", "muse", "terminal", "laboratorio", "arquivos", "painel", "estudio", "ajustes"],
  testar: ["inicio", "terminal", "meusapps", "laboratorio", "android", "arquivos", "painel", "ajustes"],
  foco: ["inicio", "projetos", "terminal", "vindex", "ajustes"],
};
/** Chegaram à barra na versão 2: quem já tinha a barra arrumada recebe estes, sem perder o que escolheu. */
const NOVOS: IdApp[] = ["inicio", "projetos", "muse", "meusapps", "estudio", "ajustes"];

export const PADRAO: Aparencia = {
  cena: "tudo", temas: { tudo: "deepnux", programar: "deepnux", testar: "floresta", foco: "meianoite" }, favs: FAVS,
  modo: "escuro", papel: "nucleo", cantos: "padrao", barra: "vidro", icones: "medios", pixo: "completo",
  nomes: false, pixoAnimado: true, leve: false, versao: 3,
};

/** Lê o que estava guardado; qualquer valor estranho volta ao padrão. Em computador fraco a barra começa sólida (o vidro pesa na placa de vídeo). */
export function ler(texto: string | null, leveAntigo = false, fraco = false): Aparencia {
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
    favs: Object.fromEntries(ids.map((c) => { const l = obj(g.favs)[c]; const velho = g.versao !== 2 && g.versao !== 3; return [c, Array.isArray(l) ? FAVS.tudo.filter((a) => l.includes(a) || (a === "vindex" && g.versao !== 3 && l.includes("documentos")) || (velho && NOVOS.includes(a) && FAVS[c].includes(a))) : FAVS[c]]; })) as Record<Cena, IdApp[]>,
    ...(Object.fromEntries(Object.entries(ESCOLHAS).map(([k, l]) => [k, um(g[k], l as readonly string[], PADRAO[k as keyof Escolhas])])) as Escolhas),
    nomes: sim(g.nomes, PADRAO.nomes), pixoAnimado: sim(g.pixoAnimado, PADRAO.pixoAnimado), leve: sim(g.leve, leveAntigo), versao: 3,
    ...(fraco && g.barra === undefined ? { barra: "solida" as const } : {}),
  };
}

/** Apps da barra: os da cena (que existem neste sistema) e, no fim, os abertos que não estão nela. */
export function naBarra(a: Aparencia, existentes: readonly IdApp[], abertos: readonly IdApp[]): IdApp[] {
  const fixos = a.favs[a.cena].filter((id) => existentes.includes(id));
  return [...fixos, ...existentes.filter((id) => !fixos.includes(id) && abertos.includes(id))];
}
/** Marca ou desmarca um app na barra da cena atual (a ordem é sempre a mesma). */
export function alternarFav(a: Aparencia, id: IdApp): Aparencia {
  const l = a.favs[a.cena];
  const nova = l.includes(id) ? l.filter((x) => x !== id) : FAVS.tudo.filter((x) => x === id || l.includes(x));
  return { ...a, favs: { ...a.favs, [a.cena]: nova } };
}

const RAIOS: Record<Aparencia["cantos"], string[] | null> = { retos: ["0.2rem", "0.25rem", "0.375rem", "0.5rem"], padrao: null, redondos: ["0.75rem", "1.1rem", "1.5rem", "2rem"] };
const CLARO = { fundo: "#dfe7ef", painel: "#ffffff", painel2: "#e9eff5", borda: "#c3cfdc", texto: "#121c28", suave: "#4b5c70", ok: "#077a50", aviso: "#935400", erro: "#be123c" };

/** Variáveis CSS que mudam; null = voltar ao valor do index.css. */
export function variaveis(a: Aparencia): Record<string, string | null> {
  const t = TEMAS[a.temas[a.cena]];
  const claro = a.modo === "claro";
  const r = RAIOS[a.cantos];
  return {
    "--color-neon": claro ? t.claro : t.neon,
    "--color-magenta": claro ? t.claro : t.magenta,
    "--ceu-1": claro ? `color-mix(in srgb, ${t.neon} 24%, ${CLARO.fundo})` : t.ceu[0],
    "--ceu-2": claro ? CLARO.fundo : t.ceu[1],
    "--papel-traco": claro ? "#ffffff" : t.neon,
    ...Object.fromEntries(Object.entries(CLARO).map(([k, v]) => [`--color-${k}`, claro ? v : null])),
    ...Object.fromEntries(["lg", "xl", "2xl", "3xl"].map((k, i) => [`--radius-${k}`, r ? r[i]! : null])),
  };
}
