// Claude ao vivo (lógica pura, testada em teste/claude.test.mjs): o que mandar ao Claude Code e como ler o que ele responde.
export type Modo = "default" | "acceptEdits" | "plan";
export type Modelo = "opus" | "sonnet" | "haiku";
export const MODOS: { id: Modo; nome: string; texto: string }[] = [
  { id: "default", nome: "Perguntar antes", texto: "Pede o seu ok a cada mudança" },
  { id: "acceptEdits", nome: "Aceitar edições", texto: "Edita os arquivos sem perguntar. Commit e push continuam pedindo ok" },
  { id: "plan", nome: "Só planejar", texto: "Mostra o plano e não mexe em nada" },
];
export const MODELOS: { id: Modelo; nome: string; texto: string }[] = [
  { id: "opus", nome: "Opus", texto: "Para tarefas difíceis. Gasta mais" },
  { id: "sonnet", nome: "Sonnet", texto: "Equilíbrio para o dia a dia" },
  { id: "haiku", nome: "Haiku", texto: "O mais rápido e econômico" },
];

export interface Fala { id: number; de: "eu" | "claude" | "aviso"; texto: string; traducao?: string }
export interface Pixo { id: string; nome: string; cor: string; linhas: string[]; feito: boolean }
export interface Pedido { id: string; ferramenta: string; entrada: Record<string, unknown>; motivo: string }
export interface Estado { falas: Fala[]; pixos: Pixo[]; pedidos: Pedido[]; rodando: boolean; sessao: string | null; mexeu: boolean; seq: number }

export const CORES = ["#29d8ff", "#ff9f6b", "#b48cff", "#4ade9b", "#ffd166", "#ff7ab6"];
const PRINCIPAL = "principal";
export const vazio = (falas: Fala[] = [], sessao: string | null = null): Estado =>
  ({ falas, pixos: [], pedidos: [], rodando: false, sessao, mexeu: false, seq: falas.reduce((m, f) => Math.max(m, f.id), 0) });

export function falar(e: Estado, de: Fala["de"], texto: string): Estado {
  const seq = e.seq + 1;
  return { ...e, seq, falas: [...e.falas, { id: seq, de, texto }].slice(-200) };
}
/** Começo de um pedido: Pixos novos. */
export const pedir = (e: Estado, texto: string): Estado => ({ ...falar(e, "eu", texto), pixos: [], rodando: true });

const texto = (v: unknown): string => (typeof v === "string" ? v : "");
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arquivo = (c: string) => c.split("/").slice(-2).join("/");

/** O que a ferramenta faz, em português (sem gastar tokens). */
export function descrever(ferramenta: string, entrada: Record<string, unknown>): string {
  const a = arquivo(texto(entrada.file_path) || texto(entrada.notebook_path));
  if (ferramenta === "Bash") return `Rodar: ${texto(entrada.command)}`;
  if (ferramenta === "Write") return `Criar o arquivo ${a}`;
  if (ferramenta === "Edit" || ferramenta === "NotebookEdit") return `Editar ${a}`;
  if (ferramenta === "Read") return `Ler ${a}`;
  if (ferramenta === "Glob" || ferramenta === "Grep") return `Procurar ${texto(entrada.pattern)}`;
  if (ferramenta === "WebFetch") return `Abrir a página ${texto(entrada.url)}`;
  if (ferramenta === "WebSearch") return `Pesquisar ${texto(entrada.query)}`;
  if (ferramenta === "ExitPlanMode") return "Seguir o plano abaixo";
  if (ferramenta === "Task" || ferramenta === "Agent") return `Chamar um ajudante: ${texto(entrada.description)}`;
  return `Usar a ferramenta ${ferramenta}`;
}
const trecho = (entrada: Record<string, unknown>): string[] =>
  (texto(entrada.content) || texto(entrada.new_string)).split("\n").filter((l) => l.trim()).slice(0, 3);

function comPixo(pixos: Pixo[], id: string, nome: string, linhas: string[]): Pixo[] {
  const p = pixos.find((x) => x.id === id);
  if (!p) return [...pixos, { id, nome, cor: CORES[pixos.length % CORES.length]!, linhas: linhas.slice(-4), feito: false }];
  return pixos.map((x) => (x.id === id ? { ...x, feito: false, linhas: [...x.linhas, ...linhas].slice(-4) } : x));
}
const concluir = (pixos: Pixo[], id: string) => pixos.map((x) => (x.id === id ? { ...x, feito: true } : x));

/** Aplica uma linha do `--output-format stream-json`. Linha que não se entende não muda nada. */
export function ler(e: Estado, linha: string): Estado {
  let m: Record<string, unknown>;
  try { m = obj(JSON.parse(linha)); } catch { return e; }
  const pai = texto(m.parent_tool_use_id);
  if (m.type === "system" && m.subtype === "init") return { ...e, sessao: texto(m.session_id) || e.sessao };
  if (m.type === "control_request") {
    const r = obj(m.request);
    if (r.subtype !== "can_use_tool") return e;
    return { ...e, pedidos: [...e.pedidos, { id: texto(m.request_id), ferramenta: texto(r.tool_name), entrada: obj(r.input), motivo: texto(r.decision_reason) }] };
  }
  if (m.type === "control_cancel_request") return { ...e, pedidos: e.pedidos.filter((p) => p.id !== m.request_id) };
  const blocos = obj(m.message).content;
  if (m.type === "assistant" && Array.isArray(blocos)) {
    let s = e;
    for (const b of blocos.map(obj)) {
      if (b.type === "text" && texto(b.text).trim()) {
        s = pai ? { ...s, pixos: comPixo(s.pixos, pai, "Pixo ajudante", [texto(b.text).trim().split("\n")[0]!]) } : falar(s, "claude", texto(b.text).trim());
      } else if (b.type === "tool_use") {
        const nome = texto(b.name), entrada = obj(b.input);
        if (nome === "Task" || nome === "Agent") s = { ...s, pixos: comPixo(s.pixos, texto(b.id), texto(entrada.description) || "Pixo ajudante", ["começando…"]) };
        else s = { ...s, pixos: comPixo(s.pixos, pai || PRINCIPAL, pai ? "Pixo ajudante" : "Pixo", [descrever(nome, entrada), ...trecho(entrada)]), mexeu: s.mexeu || ["Write", "Edit", "NotebookEdit"].includes(nome) };
      }
    }
    return s;
  }
  if (m.type === "user" && Array.isArray(blocos)) {
    let pixos = e.pixos;
    for (const b of blocos.map(obj)) if (b.type === "tool_result") pixos = concluir(pixos, texto(b.tool_use_id));
    return { ...e, pixos };
  }
  if (m.type === "result") {
    const s = { ...e, rodando: false, pedidos: [], pixos: e.pixos.map((p) => ({ ...p, feito: true })), sessao: texto(m.session_id) || e.sessao };
    return m.is_error ? falar(s, "aviso", `O Claude parou: ${texto(m.result) || texto(m.subtype) || "erro"}`) : s;
  }
  return e;
}

// ---------- formatação do que o Claude escreve ----------
export type Trecho = { tipo: "texto" | "negrito" | "codigo"; texto: string };
export type Bloco = { tipo: "bloco"; texto: string } | { tipo: "linha" | "titulo"; trechos: Trecho[] };
const trechosDe = (l: string): Trecho[] => l.split(/(`[^`]+`|\*\*(?:(?!\*\*).)+\*\*)/).filter(Boolean).map((p): Trecho =>
  p.length > 2 && p.startsWith("`") && p.endsWith("`") ? { tipo: "codigo", texto: p.slice(1, -1) }
    : p.length > 4 && p.startsWith("**") && p.endsWith("**") ? { tipo: "negrito", texto: p.slice(2, -2).replace(/`/g, "") }
      : { tipo: "texto", texto: p });
/** Markdown simples: negrito, código, títulos e listas. O resto passa como veio. */
export function formatar(t: string): Bloco[] {
  const saida: Bloco[] = [];
  let codigo: string[] | null = null;
  for (const l of t.split("\n")) {
    if (l.trim().startsWith("```")) {
      if (codigo) { saida.push({ tipo: "bloco", texto: codigo.join("\n") }); codigo = null; } else codigo = [];
    } else if (codigo) codigo.push(l);
    else {
      const titulo = /^#{1,6}\s+(.*)$/.exec(l);
      saida.push(titulo ? { tipo: "titulo", trechos: trechosDe(titulo[1]!) } : { tipo: "linha", trechos: trechosDe(l.replace(/^(\s*)[-*]\s+/, "$1• ")) });
    }
  }
  if (codigo) saida.push({ tipo: "bloco", texto: codigo.join("\n") });
  return saida;
}

// ---------- o que vai para o Claude (uma linha de JSON cada) ----------
export const iniciar = (): string => JSON.stringify({ type: "control_request", request_id: "inicio", request: { subtype: "initialize", hooks: { PreToolUse: [{ matcher: "Bash", hookCallbackIds: ["cofre"] }] } } });
export const mensagem = (t: string): string => JSON.stringify({ type: "user", message: { role: "user", content: t }, parent_tool_use_id: null, session_id: "default" });
export const controle = (id: string, request: Record<string, unknown>): string => JSON.stringify({ type: "control_request", request_id: id, request });
const resposta = (id: string, response: Record<string, unknown>): string => JSON.stringify({ type: "control_response", response: { subtype: "success", request_id: id, response } });

/** Comandos que publicam ou gravam no histórico: sempre pedem o ok, mesmo que as configurações liberem o Bash. */
export const precisaDoOk = (comando: string): boolean => /\bgit\b[\s\S]*\b(commit|push)\b|\bgh\b[\s\S]*\b(release|merge)\b/.test(comando);

/** Resposta automática ao gancho antes de cada comando; null = a linha não é o gancho. */
export function responderGancho(linha: string): string | null {
  let m: Record<string, unknown>;
  try { m = obj(JSON.parse(linha)); } catch { return null; }
  const r = obj(m.request);
  if (m.type !== "control_request" || r.subtype !== "hook_callback") return null;
  const cmd = texto(obj(obj(r.input).tool_input).command);
  return resposta(texto(m.request_id), precisaDoOk(cmd) ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: "Commit e envio precisam do seu ok" } } : {});
}
export const permitir = (p: Pedido, extra: Record<string, unknown> = {}): string => resposta(p.id, { behavior: "allow", updatedInput: { ...p.entrada, ...extra } });
export const negar = (p: Pedido): string => resposta(p.id, { behavior: "deny", message: "A pessoa não autorizou. Não tente contornar; pergunte como seguir." });

export const APROVADO = "Testei a prévia e aprovei. Rode os testes do projeto; se todos passarem, faça o commit e o push. Se algo falhar, não envie nada e me explique.";

// ---------- comandos em português ----------
export type Comando = "plugins" | "modo" | "modelo" | "nova" | "resumir" | "parar";
const COMANDOS: [Comando, RegExp][] = [
  ["plugins", /^(adicionar |instalar |ver )?plugins?$/], ["modo", /^((trocar|mudar)( de| o)? )?modo$/], ["modelo", /^((trocar|mudar)( de| o)? )?modelo$/],
  ["nova", /^(nova conversa|limpar( a)?( conversa)?)$/], ["resumir", /^resumir( a conversa)?$/], ["parar", /^(parar|pare)$/],
];
/** Só frases curtas e exatas: um pedido de verdade nunca é engolido. */
export function comandoDe(t: string): Comando | null {
  const s = t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/[.!]+$/, "");
  return COMANDOS.find(([, r]) => r.test(s))?.[0] ?? null;
}

/** Só traduz o que parece inglês: resposta em português passa direto. */
export function pareceIngles(t: string): boolean {
  const p = t.replace(/```[\s\S]*?```|`[^`]*`/g, " ").toLowerCase().match(/[a-zà-ú']+/g) ?? [];
  const en = p.filter((x) => /^(the|and|is|are|to|of|i|you|it|this|that|with|for|now|have|can|will|not)$/.test(x)).length;
  const pt = p.filter((x) => /^(o|os|que|de|do|da|não|para|com|um|uma|você|está|foi|agora|em|no|na)$/.test(x)).length;
  return en >= 2 && en > pt * 2;
}

export interface Plugin { id: string; nome: string; texto: string; instalado: boolean }
export function lerPlugins(json: string): Plugin[] {
  let m: Record<string, unknown>;
  try { m = obj(JSON.parse(json)); } catch { return []; }
  const lista = (v: unknown) => (Array.isArray(v) ? v.map(obj) : []);
  const feitos = lista(m.installed).filter((p) => !texto(p.id).endsWith("@builtin")).map((p) => ({ id: texto(p.id), nome: texto(p.displayName) || texto(p.id).split("@")[0]!, texto: texto(p.summary), instalado: true }));
  const novos = lista(m.available).filter((p) => !feitos.some((f) => f.id === p.pluginId)).map((p) => ({ id: texto(p.pluginId), nome: texto(p.name), texto: texto(p.description), instalado: false }));
  return [...feitos, ...novos].filter((p) => p.id);
}

// ---------- conversas por assunto ----------
export interface Conversa { id: string; projeto: string; titulo: string; sessao: string | null; falas: Fala[] }
export const nomeDoProjeto = (p: string): string => p || "Geral (pasta vetorial)";
export const tituloDe = (falas: Fala[]): string => (falas.find((f) => f.de === "eu")?.texto ?? "Nova conversa").slice(0, 60);
/** Guarda no topo; conversa sem nenhum pedido não entra. Fica com as 40 mais recentes. */
export function guardar(lista: Conversa[], c: Conversa): Conversa[] {
  if (!c.falas.some((f) => f.de === "eu")) return lista;
  return [{ ...c, titulo: tituloDe(c.falas), falas: c.falas.slice(-60) }, ...lista.filter((x) => x.id !== c.id)].slice(0, 40);
}

export const INSTALAR_TRADUTOR = "sudo apt install -y python3-venv && python3 -m venv ~/.local/share/deepnux/tradutor/venv && ~/.local/share/deepnux/tradutor/venv/bin/pip install ctranslate2 sentencepiece && ~/.local/share/deepnux/tradutor/venv/bin/python -I ~/.local/share/deepnux/tradutor/traduzir.py --instalar";
