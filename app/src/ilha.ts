// Ilha do Pixo (lógica pura, testada em teste/ilha.test.mjs): o que a pílula mostra e o que vai para o terminal.
export type Humor = "ok" | "rodando" | "falhou" | "dormindo";
export type Modo = "claude" | "digitar";
/** `semResposta` = nomes dos apps que o GitHub não respondeu nem agora nem em leituras anteriores (falha passageira não conta). */
export interface Builds { quebrados: string[]; rodando: string[]; semDados: number; total: number; semResposta?: string[] }
export interface Situacao { humor: Humor; titulo: string; detalhe: string }

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

/** null = GitHub não conectado ou ainda não lido. Nunca diz "tudo certo" com app sem leitura. */
export function situacao(b: Builds | null, temToken: boolean): Situacao {
  if (!temToken) return { humor: "dormindo", titulo: "Pixo", detalhe: "Conecte o GitHub no Painel Dev para eu avisar dos builds." };
  if (!b) return { humor: "dormindo", titulo: "Lendo builds", detalhe: "Buscando notícias no GitHub." };
  if (b.quebrados.length) return { humor: "falhou", titulo: n(b.quebrados.length, "build falhou", "builds falharam"), detalhe: b.quebrados.join(", ") };
  if (b.rodando.length) return { humor: "rodando", titulo: n(b.rodando.length, "build rodando", "builds rodando"), detalhe: b.rodando.join(", ") };
  if (!b.total) return { humor: "dormindo", titulo: "Leitura incompleta", detalhe: "Não há apps para ler no Painel Dev." };
  if (b.semDados) {
    if (b.semDados >= b.total) return { humor: "dormindo", titulo: "GitHub sem resposta", detalhe: "Nenhum app respondeu. Confira a internet e o token no Painel Dev." };
    const nomes = (b.semResposta ?? []).slice(0, 3).join(", ");
    return { humor: "dormindo", titulo: "Leitura incompleta", detalhe: nomes ? `Sem resposta: ${nomes}${b.semDados > 3 ? "…" : ""}. O token precisa enxergar esses repositórios.` : n(b.semDados, "app sem resposta", "apps sem resposta") };
  }
  return { humor: "ok", titulo: "Tudo certo", detalhe: "Nada falhou nem está rodando." };
}

/** Uma linha só, sem caracteres de controle: um Enter ou Ctrl escondido no texto colado não vira outro comando. */
export const umaLinha = (t: string): string => t.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").trim().slice(0, 2000);

/** O que será escrito no terminal do laboratório. No modo "claude" o pedido vai entre aspas simples: o bash não interpreta nada dele. */
export function linhaDoTerminal(texto: string, modo: Modo): string {
  const t = umaLinha(texto);
  if (!t) return "";
  return modo === "claude" ? `claude -- '${t.replace(/'/g, "'\\''")}'` : t;
}

/**
 * Texto fixo (nada digitado pela pessoa entra aqui): baixa o último DeepNux numa pasta temporária
 * imprevisível (mktemp), confere o SHA-256 contra o publicado na release do GitHub e só então instala.
 * A senha é pedida pelo próprio sudo. Sem conferência, nada é instalado.
 */
export const ATUALIZAR_NO_LINUX =
  "d=$(mktemp -d) && wget -O \"$d/deepnux.deb\" https://github.com/tonysantquees95-code/deepnux/releases/latest/download/VynxOS.deb" +
  " && python3 -c 'import hashlib,json,sys,urllib.request; a=json.load(urllib.request.urlopen(\"https://api.github.com/repos/tonysantquees95-code/deepnux/releases/latest\")); dig=[x.get(\"digest\",\"\") for x in a[\"assets\"] if x[\"name\"]==\"VynxOS.deb\"][0]; h=hashlib.sha256(open(sys.argv[1],\"rb\").read()).hexdigest(); sys.exit(0 if dig==\"sha256:\"+h else 1)' \"$d/deepnux.deb\"" +
  " && sudo apt install --reinstall \"$d/deepnux.deb\"; rm -rf \"$d\"";

const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
/** "abrir android" abre a janela; só vale com o nome exato, para não engolir um pedido ao Claude. */
export function appPedido<T extends string>(texto: string, apps: readonly { id: T; rotulo: string }[]): T | null {
  const m = /^(?:abrir|abre)(?: o| a)? (.+)$/.exec(simples(texto));
  return m ? apps.find((a) => simples(a.rotulo) === m[1])?.id ?? null : null;
}
