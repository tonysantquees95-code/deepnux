// Claude ao vivo: de um lado a conversa e os Pixos trabalhando, do outro a prévia do projeto.
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ponte } from "../ponte";
import { IconeMenu } from "../icones";
import {
  APROVADO, INSTALAR_TRADUTOR, MODELOS, MODOS, comandoDe, controle, descrever, falar, formatar, guardar, iniciar, ler, lerPlugins, mensagem, negar, nomeDoProjeto, pareceIngles, pedir, permitir, precisaDoOk, responderGancho, vazio,
  type Comando, type Conversa, type Estado, type Modelo, type Modo, type Pedido, type Pixo, type Plugin, type Trecho,
} from "../claude";
import { mandarAoTerminal } from "../pixoBus";
import type { IdApp } from "../janelas";
import { ouvirPedidos, pegarPedido } from "../claudeBus";

const CONVERSAS = "vynx.claude.conversas", PREFS = "vynx.claude.prefs";
const lerJson = <T,>(chave: string, padrao: T): T => { try { return (JSON.parse(localStorage.getItem(chave) ?? "null") as T) ?? padrao; } catch { return padrao; } };
const gravar = (chave: string, v: unknown) => { try { localStorage.setItem(chave, JSON.stringify(v)); } catch { /* sem guardar */ } };
const nova = (projeto: string): Conversa => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, projeto, titulo: "Nova conversa", sessao: null, falas: [] });
type Prefs = { modo: Modo; modelo: Modelo; equipe: boolean; projeto: string };
type Painel = null | "conversas" | "projetos" | "plugins" | "modo" | "modelo";

const botao = "min-h-10 rounded-xl border border-borda px-3 text-sm text-texto disabled:opacity-40";
const forte = "min-h-10 rounded-xl bg-neon px-4 text-sm font-bold text-fundo disabled:opacity-40";
const marcado = (sim: boolean) => (sim ? "border-neon bg-neon/15 font-bold" : "border-borda");

/** Um Pixo: capacete claro, visor escuro e o corpo na cor dele. */
function Boneco({ cor, ativo, tam }: { cor: string; ativo: boolean; tam: number }) {
  return (
    <svg viewBox="0 0 64 70" width={tam} height={(tam * 70) / 64} aria-hidden="true" className={`shrink-0 ${ativo ? "pixo-ativo" : ""}`}>
      <path d="M32 14V6" stroke="#c9d2ff" strokeWidth="3" /><circle cx="32" cy="5" r="4" fill={cor} />
      <rect x="19" y="48" width="26" height="18" rx="9" fill={cor} />
      <rect className="pixo-braco" x="9" y="52" width="9" height="12" rx="4.5" fill={cor} /><rect className="pixo-braco" x="46" y="52" width="9" height="12" rx="4.5" fill={cor} />
      <rect x="5" y="25" width="8" height="16" rx="4" fill={cor} /><rect x="51" y="25" width="8" height="16" rx="4" fill={cor} />
      <rect x="9" y="12" width="46" height="40" rx="19" fill="#e9edff" /><rect x="16" y="21" width="32" height="22" rx="11" fill="#151b3f" />
      <rect x="21" y="29" width="8" height="6" rx="3" fill="#5de6ff" /><rect x="35" y="29" width="8" height="6" rx="3" fill="#5de6ff" />
    </svg>
  );
}

const Trechos = ({ lista }: { lista: Trecho[] }) => <>{lista.map((t, i) => t.tipo === "negrito" ? <b key={i}>{t.texto}</b> : t.tipo === "codigo" ? <code key={i} className="mono rounded bg-fundo px-1 text-[0.9em]">{t.texto}</code> : t.texto)}</>;
/** Texto do Claude formatado só com elementos do React (nunca HTML montado). */
function Formatado({ texto }: { texto: string }) {
  return <>{formatar(texto).map((b, i) => b.tipo === "bloco"
    ? <pre key={i} className="mono rolagem my-1 overflow-x-auto rounded-lg bg-fundo p-2 text-[11px] whitespace-pre">{b.texto}</pre>
    : <div key={i} className={`min-h-[1lh] ${b.tipo === "titulo" ? "font-bold" : ""}`}><Trechos lista={b.trechos} /></div>)}</>;
}

function CartaoDoPixo({ p }: { p: Pixo }) {
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-2xl border bg-fundo p-2" style={{ borderColor: `${p.cor}80`, boxShadow: p.feito ? undefined : `0 0 18px ${p.cor}33` }}>
      <Boneco cor={p.cor} ativo={!p.feito} tam={42} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm"><b className="min-w-0 truncate" style={{ color: p.cor }}>{p.nome}</b><span className="ml-auto text-xs text-suave">{p.feito ? "pronto" : "trabalhando"}</span></div>
        <pre className="mono m-0 overflow-hidden text-[11px] leading-snug text-suave">{p.linhas.map((l, i) => <span key={i} className="block truncate">{l}</span>)}</pre>
      </div>
    </div>
  );
}

function CartaoDoPedido({ p, responder }: { p: Pedido; responder: (linha: string) => void }) {
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const caixa = "flex shrink-0 flex-col gap-2 rounded-2xl border-2 border-aviso bg-fundo p-3 text-sm";
  if (p.ferramenta === "AskUserQuestion") {
    const perguntas = (Array.isArray(p.entrada.questions) ? p.entrada.questions : []) as { question: string; options: { label: string; description?: string }[] }[];
    return (
      <div role="group" aria-label="Pergunta do Claude" className={caixa}>
        {perguntas.map((q) => (
          <div key={q.question} className="flex flex-col gap-2"><b>{q.question}</b>
            {q.options.map((o) => (
              <button key={o.label} type="button" aria-pressed={escolhas[q.question] === o.label} onClick={() => setEscolhas((v) => ({ ...v, [q.question]: o.label }))} className={`rounded-xl border px-3 py-2 text-left ${marcado(escolhas[q.question] === o.label)}`}>
                {escolhas[q.question] === o.label ? "✓ " : ""}{o.label}<span className="block text-xs font-normal text-suave">{o.description}</span>
              </button>
            ))}
          </div>
        ))}
        <div className="flex gap-2"><button type="button" className={forte} disabled={perguntas.some((q) => !escolhas[q.question])} onClick={() => responder(permitir(p, { answers: escolhas }))}>Responder</button><button type="button" className={botao} onClick={() => responder(negar(p))}>Pular</button></div>
      </div>
    );
  }
  const publica = p.ferramenta === "Bash" && precisaDoOk(String(p.entrada.command ?? ""));
  const detalhe = String(p.entrada.plan ?? p.entrada.new_string ?? p.entrada.content ?? "");
  return (
    <div role="group" aria-label="Pedido de permissão" className={caixa}>
      <b>{publica ? "Grava ou envia o código. Você dá o ok?" : "O Claude pede o seu ok"}</b>
      <span className="mono break-all text-xs">{descrever(p.ferramenta, p.entrada)}</span>
      {detalhe && <details><summary className="cursor-pointer text-xs text-suave">Ver o conteúdo</summary><pre className="mono rolagem max-h-40 overflow-auto whitespace-pre-wrap text-[11px]">{detalhe}</pre></details>}
      <div className="flex gap-2"><button type="button" className={forte} onClick={() => responder(permitir(p))}>Permitir</button><button type="button" className={botao} onClick={() => responder(negar(p))}>Negar</button></div>
    </div>
  );
}

export function ClaudeAoVivo({ abrirApp }: { abrirApp: (id: IdApp) => void }) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({ modo: "default", modelo: "sonnet", equipe: true, projeto: "", ...lerJson<Partial<Prefs>>(PREFS, {}) }));
  const [conversas, setConversas] = useState<Conversa[]>(() => lerJson<Conversa[]>(CONVERSAS, []));
  const [atual, setAtual] = useState<Conversa>(() => nova(prefs.projeto));
  const [estado, setEstado] = useState<Estado>(() => vazio());
  const [texto, setTexto] = useState("");
  const [painel, setPainel] = useState<Painel>(null);
  const [projetos, setProjetos] = useState<string[]>([""]);
  const [plugins, setPlugins] = useState<Plugin[] | null>(null);
  const [instalando, setInstalando] = useState("");
  const [buscaPlugin, setBuscaPlugin] = useState("");
  const [tradutor, setTradutor] = useState(false);
  const [erro, setErro] = useState("");
  const [previa, setPrevia] = useState("");
  const [ligando, setLigando] = useState(false);
  const [vista, setVista] = useState<"web" | "linux" | "celular">("celular");
  const [recarga, setRecarga] = useState(0);
  const vez = useRef(0), aberto = useRef(false), seqControle = useRef(0), traduzindo = useRef(false);
  const preparando = useRef(false);
  const campo = useRef<HTMLInputElement>(null);
  const rolo = useRef<HTMLDivElement>(null);

  const mudarPrefs = (v: Partial<Prefs>) => setPrefs((p) => { const n = { ...p, ...v }; gravar(PREFS, n); return n; });
  const aviso = useCallback((t: string) => setEstado((e) => falar(e, "aviso", t)), []);
  const enviarLinha = useCallback((linha: string) => ponte.claudeEnviar(linha).catch((x) => setErro(String(x))), []);

  useEffect(() => {
    let parar: (() => void) | undefined, saiu = false;
    void ponte.claudeOuvir((v, linha) => {
      if (v !== vez.current) return;
      const gancho = responderGancho(linha);
      if (gancho) { void enviarLinha(gancho); return; }
      setEstado((e) => ler(e, linha));
      if (linha.includes('"type":"result"')) setRecarga((r) => r + 1);
    }, (v, motivo) => {
      if (v !== vez.current) return;
      aberto.current = false;
      setEstado((e) => (e.rodando ? falar({ ...e, rodando: false, pedidos: [] }, "aviso", `A conversa fechou. ${motivo || "Confira no Terminal se o Claude está instalado e com a sua conta conectada."}`) : e));
    }).then((p) => { if (saiu) p(); else parar = p; });
    void ponte.claudeProjetos().then(setProjetos).catch((x) => setErro(String(x)));
    void ponte.tradutorEstado().then(setTradutor).catch(() => {});
    return () => { saiu = true; parar?.(); vez.current++; void ponte.claudeFechar().catch(() => {}); void ponte.previaDesligar().catch(() => {}); };
  }, [enviarLinha]);

  // guarda a conversa por assunto
  useEffect(() => {
    setConversas((l) => { const n = guardar(l, { ...atual, falas: estado.falas, sessao: estado.sessao }); if (n !== l) gravar(CONVERSAS, n); return n; });
  }, [estado.falas, estado.sessao, atual]);
  useEffect(() => { rolo.current?.scrollTo({ top: rolo.current.scrollHeight }); }, [estado.falas, estado.pixos, estado.pedidos]);

  // tradução local, uma de cada vez
  useEffect(() => {
    if (!tradutor || traduzindo.current) return;
    const alvo = estado.falas.find((f) => f.de === "claude" && f.traducao === undefined && pareceIngles(f.texto));
    if (!alvo) return;
    traduzindo.current = true;
    void ponte.traduzir(alvo.texto).catch(() => "").then((t) => {
      traduzindo.current = false;
      setEstado((e) => ({ ...e, falas: e.falas.map((f) => (f.id === alvo.id && f.texto === alvo.texto ? { ...f, traducao: t } : f)) }));
    });
  }, [estado.falas, tradutor]);

  const fecharSessao = () => { vez.current++; aberto.current = false; void ponte.claudeFechar().catch(() => {}); };
  const trocarConversa = (c: Conversa) => {
    fecharSessao(); setErro(""); setPainel(null);
    if (c.projeto !== prefs.projeto) { setPrevia(""); void ponte.previaDesligar().catch(() => {}); mudarPrefs({ projeto: c.projeto }); }
    setAtual(c); setEstado(vazio(c.falas, c.sessao));
  };

  // outra tela pediu uma conversa, um projeto ou deixou um texto pronto. No meio de um pedido nada troca.
  const atenderPedido = useRef(() => {});
  atenderPedido.current = () => {
    const p = pegarPedido();
    if (!p) return;
    if (p.texto !== undefined) { setTexto(p.texto); campo.current?.focus(); return; }
    if (estado.rodando) { aviso("O Claude ainda está trabalhando neste pedido. Espere terminar ou toque em Parar para trocar."); return; }
    if (p.conversa) { const c = conversas.find((x) => x.id === p.conversa); if (c && c.id !== atual.id) trocarConversa(c); return; }
    if (p.projeto !== undefined && (p.projeto !== atual.projeto || estado.falas.length)) trocarConversa(nova(p.projeto));
    void ponte.claudeProjetos().then(setProjetos).catch(() => {}); // a cópia pode ter acabado de chegar
  };
  useEffect(() => { atenderPedido.current(); return ouvirPedidos(() => atenderPedido.current()); }, []);

  const mandar = async (t: string) => {
    if (preparando.current) return;
    preparando.current = true; setErro("");
    const antes = vez.current;
    // memória nova antes de cada pedido; sem internet o pedido segue, com aviso
    const falha = await ponte.memoriaAtualizar().then(() => "", (x) => String(x));
    preparando.current = false;
    if (antes !== vez.current) return; // trocou de conversa ou saiu da tela enquanto atualizava
    if (falha) aviso(`${falha.slice(0, 200)}. Pendências podem estar desatualizadas.`);
    try {
      if (!aberto.current) {
        const v = ++vez.current;
        await ponte.claudeAbrir(v, atual.projeto, prefs.modo, prefs.modelo, estado.sessao, prefs.equipe);
        aberto.current = true;
        await ponte.claudeEnviar(iniciar());
      }
      setEstado((e) => pedir({ ...e, mexeu: false }, t));
      await ponte.claudeEnviar(mensagem(t));
    } catch (x) { fecharSessao(); setErro(String(x)); setEstado((e) => ({ ...e, rodando: false })); }
  };
  const parar = () => { if (aberto.current) void enviarLinha(controle(`c${++seqControle.current}`, { subtype: "interrupt" })); };

  const comando = (c: Comando) => {
    if (c === "parar") return parar();
    if (c === "plugins") {
      setPainel("plugins"); setPlugins(null);
      void ponte.claudePlugins().then((j) => setPlugins(lerPlugins(j))).catch((x) => { setPlugins([]); setErro(String(x)); });
      return;
    }
    if (c === "modo" || c === "modelo") return setPainel(c);
    if (estado.rodando) return;
    if (c === "nova") return trocarConversa(nova(atual.projeto));
    if (!estado.sessao) return aviso("Ainda não há o que resumir.");
    void mandar("/compact");
  };
  const aoEnviar = (e: FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    const c = comandoDe(t);
    if (c) { setTexto(""); return comando(c); }
    if (estado.rodando) return;
    setTexto(""); void mandar(t);
  };
  const responder = (p: Pedido) => (linha: string) => { setEstado((e) => ({ ...e, pedidos: e.pedidos.filter((x) => x.id !== p.id) })); void enviarLinha(linha); };
  const escolherModo = (modo: Modo) => { mudarPrefs({ modo }); if (aberto.current) void enviarLinha(controle(`c${++seqControle.current}`, { subtype: "set_permission_mode", mode: modo })); setPainel(null); };
  const escolherModelo = (modelo: Modelo) => { mudarPrefs({ modelo }); if (aberto.current) void enviarLinha(controle(`c${++seqControle.current}`, { subtype: "set_model", model: modelo })); setPainel(null); };
  const instalarPlugin = (p: Plugin) => {
    setInstalando(p.id); setErro("");
    // o plugin vale a partir da próxima mensagem: a conversa reabre sozinha no mesmo ponto
    void ponte.claudeInstalarPlugin(p.id).then(() => { setPlugins((l) => l?.map((x) => (x.id === p.id ? { ...x, instalado: true } : x)) ?? l); if (!estado.rodando) fecharSessao(); aviso(`Plugin ${p.nome} instalado.`); }).catch((x) => setErro(String(x))).finally(() => setInstalando(""));
  };
  const instalarTradutor = () => {
    void ponte.tradutorEstado().then(async (pronto) => {
      setTradutor(pronto);
      if (pronto) return;
      abrirApp("terminal"); await mandarAoTerminal(INSTALAR_TRADUTOR, { titulo: "Instalar o tradutor" });
    }).catch((x) => setErro(String(x)));
  };
  const ligarPrevia = () => {
    setLigando(true); setErro("");
    void ponte.previaLigar(atual.projeto).then(setPrevia).catch((x) => setErro(String(x))).finally(() => setLigando(false));
  };

  const folha = (titulo: string, filhos: ReactNode) => (
    <div role="dialog" aria-label={titulo} className="rolagem absolute inset-0 z-10 flex flex-col gap-2 overflow-y-auto rounded-2xl border border-neon/60 bg-painel p-3">
      <div className="flex items-center justify-between gap-2"><b>{titulo}</b><button type="button" className={botao} onClick={() => setPainel(null)}>Fechar</button></div>
      {filhos}
    </div>
  );
  const opcoes = <T extends string>(lista: { id: T; nome: string; texto: string }[], valor: T, escolher: (v: T) => void) => lista.map((o) => (
    <button key={o.id} type="button" aria-pressed={valor === o.id} onClick={() => escolher(o.id)} className={`shrink-0 rounded-xl border px-3 py-2 text-left text-sm ${marcado(valor === o.id)}`}>
      {valor === o.id ? "✓ " : ""}{o.nome}<span className="block text-xs font-normal text-suave">{o.texto}</span>
    </button>
  ));
  const assuntos = [...new Set(conversas.map((c) => c.projeto))];
  const trabalhando = estado.pixos.filter((p) => !p.feito).length;
  const achados = (plugins ?? []).filter((p) => `${p.nome} ${p.texto}`.toLowerCase().includes(buscaPlugin.toLowerCase())).slice(0, 40);
  const medida = vista === "web" ? "w-full" : vista === "linux" ? "w-full max-w-[640px]" : "w-full max-w-[360px]";

  return (
    <div className="@container h-full">
      <div className="flex min-h-full flex-col gap-3 @3xl:h-full @3xl:flex-row">
        <section aria-label="Conversa" className="relative flex h-[560px] min-w-0 shrink-0 flex-col gap-2 @3xl:h-full @3xl:w-[44%]">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Conversas por assunto" title="Conversas" className={botao} onClick={() => setPainel("conversas")}><IconeMenu tam={18} /></button>
            <button type="button" disabled={estado.rodando} className={`${botao} min-w-0 flex-1 truncate text-left`} onClick={() => setPainel("projetos")}>Projeto: {nomeDoProjeto(atual.projeto)}</button>
            {estado.rodando && <button type="button" className={`${botao} border-erro/60 text-erro`} onClick={parar}>Parar</button>}
          </div>
          <div ref={rolo} role="log" aria-label="Mensagens" className="rolagem flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-2xl border border-borda bg-painel/60 p-3">
            {!estado.falas.length && <p className="text-sm text-suave">Escreva o que quer criar ou mudar. Os Pixos mostram aqui o que estão fazendo.</p>}
            {estado.falas.map((f) => (
              <div key={f.id} className={`max-w-[92%] shrink-0 whitespace-pre-wrap break-words rounded-2xl border border-borda px-3 py-2 text-sm ${f.de === "eu" ? "self-end bg-neon/15" : f.de === "aviso" ? "text-aviso" : ""}`}>
                {f.de === "claude" ? <Formatado texto={f.traducao || f.texto} /> : f.texto}
                {f.traducao && <details className="mt-1 text-xs text-suave"><summary className="cursor-pointer">Ver o original em inglês</summary>{f.texto}</details>}
              </div>
            ))}
            {estado.rodando ? estado.pixos.map((p) => <CartaoDoPixo key={p.id} p={p} />) : estado.pixos.length > 0 && (
              <details className="shrink-0"><summary className="flex cursor-pointer flex-wrap items-center gap-1" aria-label="Ver o que os Pixos fizeram">{estado.pixos.map((p) => <span key={p.id} className="rounded-full border p-1" style={{ borderColor: p.cor }}><Boneco cor={p.cor} ativo={false} tam={24} /></span>)}<span className="text-xs text-suave">ver o que fizeram</span></summary><div className="mt-2 flex flex-col gap-2">{estado.pixos.map((p) => <CartaoDoPixo key={p.id} p={p} />)}</div></details>
            )}
            {estado.rodando && !trabalhando && !estado.pedidos.length && <p className="text-xs text-suave" role="status">O Claude está pensando…</p>}
            {estado.pedidos.map((p) => <CartaoDoPedido key={p.id} p={p} responder={responder(p)} />)}
          </div>
          {erro && <p role="alert" className="break-words text-sm text-erro">{erro}</p>}
          <div className="rolagem flex shrink-0 gap-2 overflow-x-auto pb-1">
            {([["plugins", "Plugins"], ["modo", "Modo"], ["modelo", "Modelo"], ["nova", "Nova conversa"], ["resumir", "Resumir"]] as const).map(([c, r]) => <button key={c} type="button" className={`${botao} shrink-0 rounded-full`} onClick={() => comando(c)}>{r}</button>)}
            <button type="button" aria-pressed={prefs.equipe} title="Vários Pixos em paralelo (gasta mais tokens). Vale na próxima conversa aberta." onClick={() => { mudarPrefs({ equipe: !prefs.equipe }); if (!estado.rodando) fecharSessao(); }} className={`min-h-10 shrink-0 rounded-full border px-3 text-sm ${marcado(prefs.equipe)}`}>{prefs.equipe ? "✓ " : ""}Equipe de Pixos</button>
            {!tradutor && <button type="button" className={`${botao} shrink-0 rounded-full`} onClick={instalarTradutor}>Instalar tradutor</button>}
          </div>
          <form onSubmit={aoEnviar} className="flex shrink-0 gap-2">
            <input ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={8000} aria-label="Seu pedido" placeholder="Seu pedido" autoComplete="off" className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-fundo px-3 text-sm outline-none focus:border-neon" />
            <button type="submit" className={forte} disabled={!texto.trim() || (estado.rodando && !comandoDe(texto))}>Pedir</button>
          </form>
          {painel === "conversas" && folha("Conversas por assunto", <>
            <button type="button" className={forte} disabled={estado.rodando} onClick={() => trocarConversa(nova(atual.projeto))}>+ Nova conversa</button>
            {assuntos.map((a) => <div key={a} className="flex flex-col gap-2"><small className="text-suave">{nomeDoProjeto(a)}</small>{conversas.filter((c) => c.projeto === a).map((c) => <button key={c.id} type="button" disabled={estado.rodando} aria-pressed={c.id === atual.id} className={`rounded-xl border px-3 py-2 text-left text-sm ${marcado(c.id === atual.id)}`} onClick={() => trocarConversa(c)}>{c.titulo}</button>)}</div>)}
            {!conversas.length && <p className="text-sm text-suave">Nenhuma conversa guardada ainda.</p>}
          </>)}
          {painel === "projetos" && folha("Escolher o projeto", <>
            {opcoes(projetos.map((p) => ({ id: p, nome: nomeDoProjeto(p), texto: p ? `~/vetorial/${p}` : "~/vetorial" })), atual.projeto, (p) => trocarConversa(nova(p)))}
            <p className="text-xs text-suave">Aparecem as pastas com git dentro de ~/vetorial.</p>
          </>)}
          {painel === "modo" && folha("Trocar o modo", opcoes(MODOS, prefs.modo, escolherModo))}
          {painel === "modelo" && folha("Trocar o modelo", opcoes(MODELOS, prefs.modelo, escolherModelo))}
          {painel === "plugins" && folha("Plugins", <>
            <input value={buscaPlugin} onChange={(e) => setBuscaPlugin(e.target.value)} aria-label="Buscar plugin" placeholder="Buscar plugin" className="min-h-10 shrink-0 rounded-xl border border-borda bg-fundo px-3 text-sm" />
            <p className="text-xs text-suave">Plugin é programa de terceiros: instale só o que você conhece.</p>
            {plugins === null && <p role="status" className="text-sm text-suave">Buscando…</p>}
            {plugins !== null && !achados.length && <p className="text-sm text-suave">Nenhum plugin encontrado.</p>}
            {achados.map((p) => <div key={p.id} className="flex shrink-0 items-center gap-2 rounded-xl border border-borda p-2"><div className="min-w-0 flex-1"><b className="block truncate text-sm">{p.nome}</b><span className="line-clamp-2 text-xs text-suave">{p.texto}</span></div><button type="button" className={p.instalado ? botao : forte} disabled={p.instalado || !!instalando} onClick={() => instalarPlugin(p)}>{p.instalado ? "Instalado ✓" : instalando === p.id ? "Instalando…" : "Instalar"}</button></div>)}
          </>)}
        </section>
        <section aria-label="Prévia ao vivo" className="flex h-[560px] min-w-0 shrink-0 flex-col gap-2 @3xl:h-full @3xl:flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <b className="mr-auto">Prévia ao vivo</b>
            {(["web", "linux", "celular"] as const).map((v) => <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)} className={`min-h-10 rounded-xl border px-3 text-sm capitalize ${marcado(vista === v)}`}>{v}</button>)}
            {previa && <button type="button" className={botao} onClick={() => setRecarga((r) => r + 1)}>Recarregar</button>}
          </div>
          <div className="flex min-h-0 flex-1 justify-center overflow-hidden rounded-2xl border border-borda bg-fundo p-2">
            {previa
              ? <iframe key={`${previa}${recarga}`} src={previa} title="Prévia do projeto" sandbox="allow-scripts allow-forms allow-same-origin" className={`h-full rounded-xl border-4 border-borda bg-white ${medida}`} />
              : <div className="flex flex-col items-center justify-center gap-3 text-center text-sm text-suave"><p>Mostra a página do projeto escolhido para você rolar, tocar e digitar.</p><button type="button" className={forte} disabled={ligando} onClick={ligarPrevia}>{ligando ? "Ligando…" : "Ligar a prévia"}</button></div>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto text-sm text-suave">{estado.rodando ? "Criando…" : estado.mexeu ? "Sua vez de testar" : "Aguardando pedido"}</span>
            <button type="button" className={botao} disabled={!estado.mexeu || estado.rodando} onClick={() => { setTexto("Ajuste: "); campo.current?.focus(); }}>Pedir ajuste</button>
            <button type="button" className={forte} disabled={!estado.mexeu || estado.rodando} onClick={() => void mandar(APROVADO)}>OK, testar e subir</button>
          </div>
        </section>
      </div>
    </div>
  );
}
