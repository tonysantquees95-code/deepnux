import { memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Logo } from "../logo";
import { IconeBusca, IconeMenu, IconeTelaCheia, Ladrilho } from "../icones";
import { PapelDeParede } from "./PapelDeParede";
import { Menu } from "./Menu";
import { ponte } from "../ponte";
import { Faixa } from "./Faixa";
import { Ilha } from "./Ilha";
import { NO_LINUX } from "../sistema";
import { CENAS, naBarra } from "../aparencia";
import { irParaAba, mudar, useAparencia, type AbaDoEstudio } from "../estiloAtual";
import { abertas, abrir, ajustarA, alternarMaximizada, ativa, fechar, focar, LARGURA_MINIMA_PARA_JANELAS, lerTamanhos, minimizar, mover, redimensionar, type Area, type IdApp, type Janela } from "../janelas";

const TODOS: { id: IdApp; rotulo: string }[] = [
  { id: "inicio", rotulo: "Início" },
  { id: "projetos", rotulo: "Projetos" },
  { id: "claude", rotulo: "Claude ao vivo" },
  { id: "muse", rotulo: "Muse" },
  { id: "terminal", rotulo: "Terminal" },
  { id: "meusapps", rotulo: "Meus apps" },
  { id: "laboratorio", rotulo: "Laboratório" },
  { id: "android", rotulo: "Android" },
  { id: "arquivos", rotulo: "Arquivos" },
  { id: "painel", rotulo: "Painel Dev" },
  { id: "entrada", rotulo: "Caixa de entrada" },
  { id: "vindex", rotulo: "Vlop Clean" },
  { id: "velox", rotulo: "15 Browser Pro" },
  { id: "estudio", rotulo: "Estúdio" },
  { id: "ajustes", rotulo: "Ajustes" },
];
// no Linux ficam só as janelas que funcionam lá; as outras dependem do Windows
const NO_LINUX_VALEM: IdApp[] = ["inicio", "projetos", "claude", "muse", "terminal", "meusapps", "android", "painel", "entrada", "vindex", "estudio", "ajustes"];
export const APPS = NO_LINUX ? TODOS.filter((a) => NO_LINUX_VALEM.includes(a.id)) : TODOS.filter((a) => !["claude", "entrada", "meusapps"].includes(a.id));
/** No Linux o Vlop Clean é um app à parte: abre na janela dele. Sem ele instalado, a janela Meus apps mostra o botão de instalar. */
const VLOP_CLEAN = "vindex";
/** O Muse é um site: abre no navegador do computador, com a conta da pessoa. */
const SITE_DO_MUSE = "https://muse.ai";
const CHAVE_TAMANHOS = "vynx.janelas";
const guardadoEm = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const rotuloDe = (id: IdApp): string => APPS.find((a) => a.id === id)!.rotulo;

function dataEHora(d: Date, curta: boolean): string {
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (curta) return hora;
  const dia = d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replace(/[.,]/g, "");
  return `${dia} ${hora}`;
}

type Renderizar = (id: IdApp, abrirApp: (id: IdApp) => void) => ReactNode;
/** Arrastar ou puxar uma janela não redesenha o que está dentro dela. */
const Conteudo = memo(function Conteudo({ id, abrirApp, renderizar }: { id: IdApp; abrirApp: (id: IdApp) => void; renderizar: Renderizar }) { return renderizar(id, abrirApp); });

/** A casca do DeepNux: barra no topo, mesa, dock de apps e janelas. Em tela estreita cada app ocupa a tela toda. */
export function Casca({ usuario, admin, mesa, renderizar }: { usuario: string; admin: boolean; mesa: (abrirApp: (id: IdApp) => void) => ReactNode; renderizar: Renderizar }) {
  const raiz = useRef<HTMLDivElement>(null);
  const cheiaRef = useRef(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const [tela, setTela] = useState<Area>({ w: 1280, h: 720 });
  const [area, setArea] = useState<Area>({ w: 1100, h: 600 });
  const [lista, setLista] = useState<Janela[]>([]);
  const [agora, setAgora] = useState(() => new Date());
  const [cheia, setCheia] = useState(false);
  const [grade, setGrade] = useState(false);
  const [busca, setBusca] = useState("");
  const [menu, setMenu] = useState(false);
  const ap = useAparencia();
  const alternarLeve = () => mudar((x) => ({ ...x, leve: !x.leve }));
  const abrirGrade = () => { setBusca(""); setMenu(false); setGrade((g) => !g); };
  const campoBusca = useRef<HTMLInputElement>(null);
  const [focarBusca, setFocarBusca] = useState(false);
  useEffect(() => { if (grade && focarBusca) campoBusca.current?.focus(); }, [grade, focarBusca]);
  const estreita = tela.w < LARGURA_MINIMA_PARA_JANELAS;

  useLayoutEffect(() => {
    const medir = () => {
      if (raiz.current) setTela({ w: raiz.current.clientWidth, h: raiz.current.clientHeight });
      if (areaRef.current) setArea({ w: areaRef.current.clientWidth, h: areaRef.current.clientHeight });
    };
    medir();
    const o = new ResizeObserver(medir);
    if (raiz.current) o.observe(raiz.current);
    if (areaRef.current) o.observe(areaRef.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => { const t = window.setInterval(() => setAgora(new Date()), 30_000); return () => window.clearInterval(t); }, []);
  useEffect(() => { setLista((l) => ajustarA(l, area)); }, [area]);
  // Tela cheia: some a barra de tarefas do Windows. Na primeira vez abre assim; a escolha fica guardada. F11 alterna.
  const alternarCheia = useCallback((ativar?: boolean) => {
    const quero = ativar ?? !cheiaRef.current;
    ponte.telaCheia(quero).then((v) => { cheiaRef.current = v; setCheia(v); try { localStorage.setItem("vynx.telacheia", v ? "1" : "0"); } catch { /* sem guardar */ } }).catch(() => {});
  }, []);
  useEffect(() => {
    let guardado: string | null = null;
    try { guardado = localStorage.getItem("vynx.telacheia"); } catch { /* sem guardar */ }
    // no Linux não abre em tela cheia sozinho: o painel do sistema fica à vista
    if (NO_LINUX ? guardado === "1" : guardado !== "0") alternarCheia(true);
    const tecla = (e: KeyboardEvent) => { if (e.key === "F11") { e.preventDefault(); alternarCheia(); } };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alternarCheia]);

  const [tamanhos, setTamanhos] = useState(() => lerTamanhos(guardadoEm(CHAVE_TAMANHOS)));
  const [aviso, setAviso] = useState("");
  useEffect(() => { if (!aviso) return; const t = window.setTimeout(() => setAviso(""), 4000); return () => window.clearTimeout(t); }, [aviso]);
  const abrirApp = useCallback((id: IdApp) => {
    setGrade(false); setMenu(false);
    if (id === "inicio") { setLista((l) => l.map((j) => ({ ...j, min: true }))); return; } // o Início é a própria mesa
    if (id === "muse") { ponte.abrirLink(SITE_DO_MUSE).then(() => setAviso("O Muse abre no navegador do computador.")).catch((e) => setAviso(String(e))); return; }
    if (id === "vindex" && NO_LINUX) {
      void ponte.appsInstalados().then((l) => {
        if (l.some(([p]) => p === VLOP_CLEAN)) return ponte.appAbrir(VLOP_CLEAN).then(() => setAviso("Abrindo o Vlop Clean na janela dele."));
        setAviso("Instale o Vlop Clean uma vez, aqui em Meus apps."); setLista((x) => abrir(x, "meusapps", area, tamanhos.meusapps));
      }).catch((e) => setAviso(String(e)));
      return;
    }
    setLista((l) => abrir(l, id, area, tamanhos[id]));
  }, [area, tamanhos]);
  const naFrente = ativa(lista);
  const conteudoDaMesa = useMemo(() => mesa(abrirApp), [mesa, abrirApp]);

  /** Arrastar a janela pela barra de título. */
  const arrastar = (id: IdApp, e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const j = lista.find((x) => x.id === id);
    if (!j || j.max) return;
    const dx = e.clientX - j.x, dy = e.clientY - j.y;
    const alvo = e.currentTarget;
    alvo.setPointerCapture(e.pointerId);
    const mexer = (ev: PointerEvent) => setLista((l) => mover(l, id, ev.clientX - dx, ev.clientY - dy, area));
    const soltar = () => { alvo.removeEventListener("pointermove", mexer); alvo.removeEventListener("pointerup", soltar); alvo.removeEventListener("pointercancel", soltar); };
    alvo.addEventListener("pointermove", mexer); alvo.addEventListener("pointerup", soltar); alvo.addEventListener("pointercancel", soltar);
  };

  /** Puxar o canto de baixo, à direita: muda o tamanho e guarda para a próxima vez. */
  const puxar = (id: IdApp, e: React.PointerEvent<HTMLSpanElement>) => {
    const j = lista.find((x) => x.id === id);
    if (!j || j.max) return;
    e.preventDefault();
    const X = e.clientX, Y = e.clientY, alvo = e.currentTarget;
    let ultimo = { w: j.w, h: j.h };
    alvo.setPointerCapture(e.pointerId);
    const mexer = (ev: PointerEvent) => setLista((l) => { const n = redimensionar(l, id, j.w + ev.clientX - X, j.h + ev.clientY - Y, area); const x = n.find((k) => k.id === id); if (x) ultimo = { w: x.w, h: x.h }; return n; });
    const soltar = () => {
      alvo.removeEventListener("pointermove", mexer); alvo.removeEventListener("pointerup", soltar); alvo.removeEventListener("pointercancel", soltar);
      setTamanhos((t) => { const n = { ...t, [id]: ultimo }; try { localStorage.setItem(CHAVE_TAMANHOS, JSON.stringify(n)); } catch { /* sem guardar */ } return n; });
    };
    alvo.addEventListener("pointermove", mexer); alvo.addEventListener("pointerup", soltar); alvo.addEventListener("pointercancel", soltar);
  };

  const lado = { pequenos: 36, medios: 44, grandes: 56 }[ap.icones];
  const comNomes = estreita || ap.nomes;
  const botao = (a: { id: IdApp; rotulo: string }) => {
    const foco = a.id === "inicio" ? naFrente === null : naFrente === a.id, aberta = foco || abertas(lista, a.id);
    return (
      <button key={a.id} aria-label={a.rotulo} aria-current={foco ? "page" : undefined} title={a.rotulo}
        onClick={() => { if (foco && a.id !== "inicio") { setGrade(false); setLista((l) => minimizar(l, a.id)); } else abrirApp(a.id); }}
        className={`relative flex shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-1 pb-2 pt-1 text-[11px] ${comNomes ? "w-[74px]" : ""} ${foco ? "bg-texto/10" : "hover:bg-texto/5"}`}>
        <Ladrilho id={a.id} tam={estreita ? 40 : lado} />
        {comNomes && <span className={`max-w-full truncate ${foco ? "font-bold" : ""}`}>{a.rotulo}</span>}
        {aberta && <span aria-hidden className={`absolute bottom-0.5 h-[3px] rounded-full bg-neon ${foco ? "w-5" : "w-2"}`} />}
      </button>
    );
  };
  const classeFerramenta = estreita ? "flex min-h-14 min-w-[62px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg text-[11px]" : "grid h-12 w-12 shrink-0 place-items-center rounded-lg";
  const ferramentas = (
    <>
      <button aria-label="Aplicativos" aria-expanded={grade} title="Aplicativos" onClick={() => { setFocarBusca(false); abrirGrade(); }} className={`${classeFerramenta} ${grade ? "bg-texto/15" : "hover:bg-texto/10"}`}><Logo tam={estreita ? 34 : 38} />{estreita && <span>Apps</span>}</button>
      <button aria-label="Buscar" title="Buscar" onClick={() => { setFocarBusca(true); setBusca(""); setMenu(false); setGrade(true); }} className={`${classeFerramenta} text-suave hover:bg-texto/10 hover:text-texto`}><IconeBusca tam={22} />{estreita && <span>Buscar</span>}</button>
    </>
  );
  const ids = APPS.map((a) => a.id);
  const porId = (id: IdApp) => APPS.find((a) => a.id === id)!;
  const noDock = naBarra(ap, ids, ids.filter((id) => abertas(lista, id))).map(porId);
  const fundoDaBarra = ap.barra === "solida" ? "bg-painel" : "bg-painel/80 backdrop-blur";
  const dock = (
    <div className={estreita ? "order-3 shrink-0" : "order-3 flex shrink-0 justify-center px-3 pb-3 pt-1"}>
      <nav aria-label="Seções" className={estreita ? `flex gap-0.5 overflow-x-auto px-1 py-1 ${fundoDaBarra}` : `rolagem flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl ${fundoDaBarra} px-2 py-1.5 shadow-xl shadow-black/30`}>
        {ferramentas}
        {!estreita && <span aria-hidden className="mx-1 h-8 w-px shrink-0 bg-borda" />}
        {noDock.map(botao)}
      </nav>
    </div>
  );
  const achados = APPS.filter((a) => a.rotulo.toLowerCase().includes(busca.trim().toLowerCase()));

  // a barra de cima só leva o uso do computador quando ele cabe inteiro ao lado da ilha
  const faixaNoTopo = tela.w >= (NO_LINUX ? 1200 : 1400);

  return (
    <div ref={raiz} className="relative flex h-full flex-col overflow-hidden bg-fundo">
      <PapelDeParede qual={ap.papel} />
      <header className="relative grid h-[52px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-3" style={{ zIndex: 60 }}>
        <div className="flex min-w-0 items-center gap-2.5">
          {tela.w >= 380 && <Logo tam={32} />}
          <button aria-label="Abrir menu" aria-expanded={menu} title="Menu" onClick={() => { setGrade(false); setMenu((m) => !m); }} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-texto hover:bg-texto/10"><IconeMenu tam={22} /></button>
          {tela.w >= 900 && <b className="titulo truncate text-base">DeepNux</b>}
        </div>
        <Ilha apps={APPS} abrirApp={abrirApp} compacta={ap.pixo === "compacto" || ap.cena === "foco"} animado={ap.pixoAnimado && !ap.leve} />
        <div className="flex min-w-0 items-center justify-end gap-2.5 text-xs text-suave">
          {faixaNoTopo && <Faixa />}
          {!estreita && <time dateTime={agora.toISOString()} className="titulo shrink-0 text-sm text-texto">{dataEHora(agora, tela.w < 1600)}</time>}
          {tela.w >= 360 && <button onClick={() => alternarCheia()} aria-label={cheia ? "Sair da tela cheia" : "Tela cheia"} aria-pressed={cheia} title={cheia ? "Sair da tela cheia (F11)" : "Tela cheia (F11)"} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-texto hover:bg-texto/10"><IconeTelaCheia cheia={cheia} /></button>}
          {tela.w >= 1700 && <span className="max-w-[10vw] truncate text-texto" title={usuario}>{usuario}{admin ? " · admin" : ""}</span>}
        </div>
      </header>
      {!faixaNoTopo && <div className="relative flex shrink-0 justify-center px-2 pb-1 sm:justify-end sm:px-3" style={{ zIndex: 50 }}><Faixa /></div>}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div ref={areaRef} className="relative order-1 min-h-0 min-w-0 flex-1 overflow-hidden">
          <section aria-label="Mesa de trabalho" className="rolagem absolute inset-0 overflow-y-auto px-3 pb-6 pt-2 sm:px-6 lg:px-9" style={{ zIndex: 0 }}>
            <div role="radiogroup" aria-label="Cena" className="mb-3 flex flex-wrap gap-2 lg:float-right lg:mb-0">
              {CENAS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={ap.cena === x.id} onClick={() => mudar((v) => ({ ...v, cena: x.id }))} className={`min-h-9 rounded-lg px-4 text-xs ${ap.cena === x.id ? "bg-neon font-bold text-fundo" : "bg-painel/85 text-texto"}`}>{x.rotulo}</button>)}
            </div>
            {conteudoDaMesa}
          </section>
          {grade && (
            <div role="dialog" aria-label="Aplicativos" className="rolagem absolute inset-0 overflow-y-auto bg-fundo/95 p-5" style={{ zIndex: 9000 }}>
              <div className="mb-4 flex items-center justify-between"><b>Aplicativos</b><button onClick={() => setGrade(false)} className="min-h-9 rounded-xl border border-borda px-3 text-sm">Fechar</button></div>
              <input ref={campoBusca} value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && achados[0]) abrirApp(achados[0].id); if (e.key === "Escape") setGrade(false); }} aria-label="Buscar aplicativo" placeholder="Buscar aplicativo" autoComplete="off" className="mb-4 min-h-11 w-full rounded-full border border-borda bg-painel px-4 text-sm outline-none focus:border-neon" />
              <div className="grid content-start gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))" }}>
                {achados.map((a) => (
                  <button key={a.id} aria-label={`Abrir ${a.rotulo}`} onClick={() => abrirApp(a.id)} className="flex min-h-[96px] flex-col items-center justify-center gap-2.5 rounded-xl px-1 py-3 text-xs hover:bg-painel">
                    <Ladrilho id={a.id} tam={52} /><span className="max-w-full truncate px-1">{a.rotulo}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {lista.map((j) => {
            const cheia = estreita || j.max;
            const escondida = j.min || (estreita && j.id !== naFrente);
            const foco = naFrente === j.id;
            const pos = cheia ? { left: 0, top: 0, width: "100%", height: "100%" } : { left: j.x, top: j.y, width: j.w, height: j.h };
            return (
              <section key={j.id} aria-label={`Janela ${rotuloDe(j.id)}`} hidden={escondida} onPointerDownCapture={() => { if (!foco) setLista((l) => focar(l, j.id)); }}
                style={{ ...pos, zIndex: j.z }}
                className={`absolute flex flex-col overflow-hidden bg-painel ${cheia ? "" : `rounded-xl ring-1 ${foco ? "shadow-2xl shadow-black/50 ring-texto/20" : "shadow-lg shadow-black/40 ring-borda"}`}`}>
                {!estreita && (
                  <div onPointerDown={(e) => arrastar(j.id, e)} onDoubleClick={() => setLista((l) => alternarMaximizada(l, j.id))}
                    className="flex h-10 shrink-0 cursor-grab touch-none select-none items-center gap-3 bg-painel2 px-3 active:cursor-grabbing">
                    {/* barra no formato do Linux Mint: título no centro; minimizar, maximizar e fechar à direita */}
                    <span aria-hidden className="w-[92px] shrink-0" />
                    <span className="min-w-0 titulo flex-1 truncate text-center text-sm text-texto">{rotuloDe(j.id)}</span>
                    <div className="flex w-[92px] shrink-0 items-center justify-end gap-1">
                      <button aria-label={`Minimizar ${rotuloDe(j.id)}`} title="Minimizar" onClick={() => setLista((l) => minimizar(l, j.id))} className="grid h-7 w-7 place-items-center rounded-full text-texto hover:bg-texto/10"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h8" /></svg></button>
                      <button aria-label={`${j.max ? "Restaurar" : "Maximizar"} ${rotuloDe(j.id)}`} title={j.max ? "Restaurar" : "Maximizar"} onClick={() => setLista((l) => alternarMaximizada(l, j.id))} className="grid h-7 w-7 place-items-center rounded-full text-texto hover:bg-texto/10"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 3.5h3v3M12.5 3.5L9 7M6.5 12.5h-3v-3M3.5 12.5L7 9" /></svg></button>
                      <button aria-label={`Fechar ${rotuloDe(j.id)}`} title="Fechar" onClick={() => setLista((l) => fechar(l, j.id))} className="grid h-7 w-7 place-items-center rounded-full"><span className="grid h-6 w-6 place-items-center rounded-full bg-neon text-fundo"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg></span></button>
                    </div>
                  </div>
                )}
                <div className="rolagem min-h-0 flex-1 overflow-y-auto p-4 md:p-6"><Suspense fallback={<p role="status" className="text-sm text-suave">Abrindo…</p>}><Conteudo id={j.id} abrirApp={abrirApp} renderizar={renderizar} /></Suspense></div>
                {!cheia && <span aria-hidden title="Puxe para mudar o tamanho" onPointerDown={(e) => puxar(j.id, e)} className="absolute bottom-0 right-0 grid h-6 w-6 cursor-nwse-resize touch-none place-items-center text-suave"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14 5L5 14M14 10l-4 4" /></svg></span>}
              </section>
            );
          })}
        </div>
        {dock}
      </div>
      {aviso && <p role="status" className="absolute bottom-28 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg bg-texto px-4 py-3 text-sm font-semibold text-fundo" style={{ zIndex: 9400 }}>{aviso}</p>}
      {menu && <Menu apps={APPS} abrirApp={abrirApp} fechar={() => setMenu(false)} leve={ap.leve} alternarLeve={alternarLeve} abrirEstudio={(aba: AbaDoEstudio) => { irParaAba(aba); abrirApp("estudio"); }} cheia={cheia} alternarCheia={() => alternarCheia()} usuario={usuario} />}
    </div>
  );
}
