// Ilha do Pixo: pílula na barra do topo; ao tocar, abre a caixa para mandar pedidos ao laboratório.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { appPedido, ATUALIZAR_NO_LINUX, linhaDoTerminal, situacao, umaLinha, type Builds, type Humor, type Modo } from "../ilha";
import { API_GITHUB, APPS_DO_PAINEL, lerRodadas } from "../github";
import { estadoDoApp, type ResumoApp } from "../painel";
import { laboratorios } from "../laboratorio";
import { ponte } from "../ponte";
import { labLigado, mandarAoTerminal, ouvirPixo } from "../pixoBus";
import type { IdApp } from "../janelas";
import { NO_LINUX } from "../sistema";
import { ATALHOS } from "../atalhos";
import { listar, MUDOU } from "../entrada";
import { SeloTrabalhando } from "./SeloTrabalhando";

const QUADROS = import.meta.glob("../pixo/pixo_*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const quadrosDe = (h: Humor) => Object.keys(QUADROS).filter((k) => k.includes(`pixo_${h}_`)).sort().map((k) => QUADROS[k]!);
const COR: Record<Humor, string> = { ok: "bg-ok", rodando: "bg-aviso", falhou: "bg-erro", dormindo: "bg-suave" };
const lerToken = (): string => { try { return localStorage.getItem("vynx.github.token") ?? ""; } catch { return ""; } };

function Pixo({ humor, tam, animado }: { humor: Humor; tam: number; animado: boolean }) {
  const [i, setI] = useState(0);
  const quadros = quadrosDe(humor);
  useEffect(() => {
    setI(0);
    if (!animado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => { if (document.visibilityState === "visible") setI((x) => x + 1); }, 220);
    return () => window.clearInterval(t);
  }, [humor, animado]);
  return <img src={quadros[i % quadros.length]} alt="" width={tam} height={tam} className="shrink-0" draggable={false} />;
}

/** Última leitura boa de cada app: uma falha passageira do GitHub não vira "Leitura incompleta". */
const ULTIMAS = new Map<string, ResumoApp["rodadas"]>();
const esperar = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

async function lerApp(app: ResumoApp["app"], token: string): Promise<ResumoApp> {
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try {
      const r = await fetch(`${API_GITHUB}/repos/${app.repo}/actions/runs?per_page=8`, { headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` } });
      if (r.ok) { const rodadas = lerRodadas(await r.json()); ULTIMAS.set(app.id, rodadas); return { app, versao: null, rodadas, erro: false }; }
      if (r.status === 401 || r.status === 403 || r.status === 404) break; // token sem acesso ou limite do GitHub: repetir não adianta
    } catch { /* sem rede agora: tenta mais uma vez */ }
    await esperar(800);
  }
  const guardadas = ULTIMAS.get(app.id);
  return guardadas ? { app, versao: null, rodadas: guardadas, erro: false } : { app, versao: null, rodadas: [], erro: true };
}

async function lerBuilds(token: string): Promise<Builds> {
  const rs = await Promise.all(APPS_DO_PAINEL.map((app) => lerApp(app, token)));
  const com = (e: string) => rs.filter((r) => estadoDoApp(r) === e).map((r) => r.app.nome);
  const sem = rs.filter((r) => r.erro).map((r) => r.app.nome);
  return { quebrados: com("falhou"), rodando: com("rodando"), semDados: sem.length, semResposta: sem, total: rs.length };
}

export function Ilha({ apps, abrirApp, compacta, animado }: { apps: readonly { id: IdApp; rotulo: string }[]; abrirApp: (id: IdApp) => void; compacta: boolean; animado: boolean }) {
  const [atalhos, setAtalhos] = useState(false);
  const [atalho, setAtalho] = useState("");
  const [aberta, setAberta] = useState(false);
  const [builds, setBuilds] = useState<Builds | null>(null);
  const [token, setToken] = useState(lerToken);
  const [lab, setLab] = useState(labLigado);
  const [modo, setModo] = useState<Modo>("claude");
  const [texto, setTexto] = useState("");
  const [resposta, setResposta] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const [chegou, setChegou] = useState(0);
  const base = situacao(builds, !!token);
  // build quebrado continua em primeiro lugar; fora isso o Pixo avisa o que chegou na Caixa de entrada
  const s = chegou && base.humor !== "falhou" ? { ...base, titulo: `Chegou do celular (${chegou})`, detalhe: "Veio do celular. Nada abre sozinho." } : base;
  useEffect(() => {
    if (!NO_LINUX) return;
    let vivo = true;
    const olhar = () => { if (document.visibilityState === "visible") void listar().then((c) => { if (vivo) setChegou(c.itens.length); }).catch(() => { if (vivo) setChegou(0); }); };
    olhar();
    const t = window.setInterval(olhar, 60_000);
    window.addEventListener(MUDOU, olhar);
    return () => { vivo = false; window.clearInterval(t); window.removeEventListener(MUDOU, olhar); };
  }, []);

  useEffect(() => ouvirPixo(() => setLab(labLigado())), []);
  useEffect(() => {
    const t = window.setInterval(() => setToken(lerToken()), 5_000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    setBuilds(null);
    ULTIMAS.clear();
    if (!token) return;
    let vivo = true;
    const ler = () => { if (document.visibilityState === "visible") void lerBuilds(token).then((b) => { if (vivo) setBuilds(b); }); };
    ler();
    const t = window.setInterval(ler, 300_000);
    return () => { vivo = false; window.clearInterval(t); };
  }, [token]);
  useEffect(() => {
    if (!aberta) return;
    setResposta("");
    campo.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAberta(false); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberta]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!umaLinha(texto)) return;
    const destino = appPedido(texto, apps);
    if (destino) { setTexto(""); setAberta(false); abrirApp(destino); return; }
    try {
      if (!NO_LINUX && !labLigado()) {
        const estado = await ponte.estadoWsl();
        if (!estado.instalado || !laboratorios(estado.distros).length) { setResposta("Você ainda não tem um laboratório. Crie o laboratório principal na janela Laboratório."); return; }
      }
      const linha = linhaDoTerminal(texto, modo);
      abrirApp("terminal");
      await mandarAoTerminal(linha);
      setTexto(""); setAberta(false);
      // o Claude fica aberto no terminal: o próximo texto é continuação da conversa
      if (modo === "claude") setModo("digitar");
    } catch (x) { setResposta(x instanceof Error ? x.message : String(x)); }
  };

  const atualizar = async () => {
    try {
      abrirApp("terminal");
      await mandarAoTerminal(ATUALIZAR_NO_LINUX);
      setAberta(false);
    } catch (x) { setResposta(x instanceof Error ? x.message : String(x)); }
  };

  const opcao = (id: Modo, rotulo: string) => (
    <button type="button" role="radio" aria-checked={modo === id} onClick={() => setModo(id)}
      className={`min-h-10 flex-1 rounded-full border px-3 text-xs ${modo === id ? "border-neon bg-neon font-bold text-fundo" : "border-borda text-texto"}`}>{rotulo}</button>
  );

  return (
    <>
      <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} aria-haspopup="dialog" aria-label={`Pixo: ${s.titulo}. Mandar um pedido`}
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black text-sm font-semibold text-white ${compacta ? "" : "md:w-72 md:justify-start md:gap-3 md:pl-2 md:pr-4"} ${s.humor === "rodando" && animado ? "ilha-trabalhando" : ""}`}>
        <Pixo humor={s.humor} tam={34} animado={animado} />
        {!compacta && <span className="hidden min-w-0 flex-1 truncate text-left md:block">{s.titulo}</span>}
        {/* rodando: o selo de "trabalhando" da suíte (o mesmo da Mayvis AI) no lugar do ponto */}
        {s.humor === "rodando" && animado
          ? <span aria-hidden className={`absolute -bottom-0.5 -right-0.5 grid place-items-center rounded-full bg-black text-neon ${compacta ? "" : "md:static md:bg-transparent"}`}><SeloTrabalhando tamanho={16} /></span>
          : <span aria-hidden className={`absolute bottom-0 right-0 h-2 w-2 shrink-0 rounded-full ${compacta ? "" : "md:static"} ${COR[s.humor]}`} />}
      </button>
      {aberta && createPortal(
        <div className="fixed inset-0 flex items-start justify-center p-2" style={{ zIndex: 9500 }}>
          <button type="button" aria-label="Fechar o Pixo" onClick={() => setAberta(false)} className="absolute inset-0 bg-black/60" />
          <div role="dialog" aria-label="Pixo" className="rolagem relative flex max-h-full w-full max-w-md flex-col gap-3 overflow-y-auto rounded-3xl border border-borda bg-painel p-4">
            <div className="flex items-center gap-3">
              <Pixo humor={s.humor} tam={56} animado={animado} />
              <div className="min-w-0 flex-1"><b className="block">{s.titulo}</b><span className="block break-words text-xs text-suave">{s.detalhe}</span></div>
              <button type="button" onClick={() => setAberta(false)} className="min-h-9 rounded-xl border border-borda px-3 text-sm">Fechar</button>
            </div>
            {chegou > 0 && <button type="button" onClick={() => { setAberta(false); abrirApp("entrada"); }} className="min-h-11 shrink-0 rounded-xl border border-neon/60 px-3 text-sm font-bold text-neon">Abrir a Caixa de entrada ({chegou})</button>}
            <div role="radiogroup" aria-label="Para onde vai o texto" className="flex gap-2">
              {opcao("claude", "Novo pedido ao Claude")}
              {opcao("digitar", "Digitar no terminal")}
            </div>
            <form onSubmit={(e) => void enviar(e)} className="flex gap-2">
              <input ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} aria-label="Pedido para o Pixo" autoComplete="off" spellCheck={false}
                placeholder={modo === "claude" ? "O que o Claude deve fazer?" : "Comando ou resposta"}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-borda bg-fundo px-3 text-sm text-texto outline-none focus:border-neon" />
              <button type="submit" className="min-h-11 rounded-xl bg-neon px-4 text-sm font-bold text-fundo">Enviar</button>
            </form>
            <p className="text-xs text-suave">{NO_LINUX ? "Roda neste computador, com o seu usuário." : lab ? `Vai para o terminal ligado no laboratório ${lab}.` : "Abre o Terminal, conecta no laboratório e envia."} Para abrir uma janela, escreva, por exemplo, “abrir {NO_LINUX ? "documentos" : "android"}”.</p>
            {NO_LINUX && (
              <div className="flex flex-col gap-1 border-t border-borda pt-3">
                <button type="button" onClick={() => void atualizar()} className="min-h-11 rounded-xl border border-neon px-4 text-sm font-bold text-texto">Atualizar o DeepNux</button>
                <span className="text-xs text-suave">Use com o terminal livre, sem o Claude aberto. Digite sua senha se pedir e, ao terminar, feche e abra o app.</span>
              </div>
            )}
            <div className="flex flex-col gap-2 border-t border-borda pt-3">
              <button type="button" aria-expanded={atalhos} onClick={() => setAtalhos((v) => !v)} className="min-h-11 rounded-xl border border-borda px-4 text-sm font-bold text-texto">{atalhos ? "Esconder os atalhos" : "Atalhos do terminal"}</button>
              {atalhos && <>
                <p className="text-xs text-suave">Toque para ler. Dentro do Claude alguns mudam de função.</p>
                <ul className="space-y-1.5">
                  {ATALHOS.map((x) => (
                    <li key={x.tecla} className="rounded-xl border border-borda bg-fundo">
                      <button type="button" aria-expanded={atalho === x.tecla} onClick={() => setAtalho((v) => (v === x.tecla ? "" : x.tecla))} className="flex min-h-11 w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 text-left text-sm">
                        <kbd className="mono rounded-md border border-neon/50 px-2 py-0.5 text-xs text-neon">{x.tecla}</kbd><span>{x.titulo}</span>
                      </button>
                      {atalho === x.tecla && <p className="px-3 pb-3 text-xs text-suave">{x.texto}</p>}
                    </li>
                  ))}
                </ul>
              </>}
            </div>
            {resposta && <p role="alert" className="text-sm text-aviso">{resposta}</p>}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
