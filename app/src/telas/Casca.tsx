import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "../logo";
import { IconeApp, IconeBusca, IconeMenu, IconeTelaCheia } from "../icones";
import banner from "../marca/banner.webp";
import { Menu } from "./Menu";
import { ponte } from "../ponte";
import { Faixa } from "./Faixa";
import { Ilha } from "./Ilha";
import { NO_LINUX } from "../sistema";
import { CENAS, naBarra, naMesa } from "../aparencia";
import { irParaAba, mudar, useAparencia, type AbaDoEstudio } from "../estiloAtual";
import { abertas, abrir, ajustarA, alternarMaximizada, ativa, fechar, focar, LARGURA_MINIMA_PARA_JANELAS, minimizar, mover, type Area, type IdApp, type Janela } from "../janelas";

const TODOS: { id: IdApp; rotulo: string }[] = [
  { id: "inicio", rotulo: "Início" },
  { id: "claude", rotulo: "Claude ao vivo" },
  { id: "entrada", rotulo: "Caixa de entrada" },
  { id: "laboratorio", rotulo: "Laboratório" },
  { id: "terminal", rotulo: "Terminal" },
  { id: "android", rotulo: "Android" },
  { id: "arquivos", rotulo: "Arquivos" },
  { id: "painel", rotulo: "Painel Dev" },
  { id: "documentos", rotulo: "Documentos" },
  { id: "vindex", rotulo: "Vlop Clean" },
  { id: "velox", rotulo: "15 Browser Pro" },
  { id: "estudio", rotulo: "Estúdio" },
  { id: "ajustes", rotulo: "Ajustes" },
];
// no Linux ficam só as janelas que funcionam lá; as outras dependem do Windows
const NO_LINUX_VALEM: IdApp[] = ["inicio", "claude", "entrada", "terminal", "android", "painel", "documentos", "estudio", "ajustes"];
export const APPS = NO_LINUX ? TODOS.filter((a) => NO_LINUX_VALEM.includes(a.id)) : TODOS.filter((a) => a.id !== "claude" && a.id !== "entrada");
const rotuloDe = (id: IdApp): string => APPS.find((a) => a.id === id)!.rotulo;

function dataEHora(d: Date, curta: boolean): string {
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (curta) return hora;
  const dia = d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replace(/[.,]/g, "");
  return `${dia} ${hora}`;
}

/** A casca do DeepNux: barra no topo, dock de apps e janelas. Em tela estreita cada app ocupa a tela toda. */
export function Casca({ usuario, admin, renderizar }: { usuario: string; admin: boolean; renderizar: (id: IdApp, abrirApp: (id: IdApp) => void) => ReactNode }) {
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

  const abrirApp = useCallback((id: IdApp) => { setGrade(false); setMenu(false); setLista((l) => abrir(l, id, area)); }, [area]);
  const naFrente = ativa(lista);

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

  const lado = { pequenos: 18, medios: 22, grandes: 28 }[ap.icones];
  const caixa = ap.nomes ? "min-h-14 min-w-[68px] flex-col gap-0.5 px-1 text-[10px]" : { pequenos: "h-9 w-9", medios: "h-11 w-11", grandes: "h-14 w-14" }[ap.icones];
  const comNomes = estreita || ap.nomes;
  const botao = (a: { id: IdApp; rotulo: string }) => {
    const foco = naFrente === a.id, aberta = abertas(lista, a.id);
    return (
      <button key={a.id} aria-label={a.rotulo} aria-current={foco ? "page" : undefined} title={a.rotulo}
        onClick={() => { setGrade(false); if (foco) setLista((l) => minimizar(l, a.id)); else setLista((l) => abrir(l, a.id, area)); }}
        className={`relative flex shrink-0 items-center justify-center rounded-xl border ${estreita ? "min-h-14 min-w-[68px] flex-col gap-0.5 rounded-none border-transparent text-[10px]" : caixa} ${foco ? "border-neon bg-neon font-bold text-fundo" : aberta ? "border-neon/50 bg-fundo text-texto" : "border-transparent text-suave hover:bg-fundo hover:text-texto"}`}>
        <IconeApp id={a.id} tam={lado} />
        {comNomes && <span className="max-w-full truncate px-0.5">{a.rotulo}</span>}
        {aberta && !foco && <span aria-hidden className={`absolute h-1 w-1 rounded-full bg-neon ${estreita ? "bottom-1" : "left-0.5 top-1/2 -translate-y-1/2"}`} />}
      </button>
    );
  };
  const classeFerramenta = estreita ? "flex min-h-14 min-w-[68px] shrink-0 flex-col items-center justify-center gap-0.5 text-[10px]" : "grid h-11 w-11 shrink-0 place-items-center rounded-xl";
  const ferramentas = (
    <>
      <button aria-label="Aplicativos" aria-expanded={grade} title="Aplicativos" onClick={() => { setFocarBusca(false); abrirGrade(); }} className={`${classeFerramenta} ${grade ? "bg-neon/20" : "bg-texto/5 hover:bg-texto/10"}`}><Logo tam={estreita ? 32 : 40} />{estreita && <span>Apps</span>}</button>
      <button aria-label="Buscar" title="Buscar" onClick={() => { setFocarBusca(true); setBusca(""); setMenu(false); setGrade(true); }} className={`${classeFerramenta} text-suave hover:bg-texto/10 hover:text-texto`}><IconeBusca tam={22} />{estreita && <span>Buscar</span>}</button>
    </>
  );
  const ids = APPS.map((a) => a.id);
  const porId = (id: IdApp) => APPS.find((a) => a.id === id)!;
  const noDock = naBarra(ap, ids, ids.filter((id) => abertas(lista, id))).map(porId);
  const fundoDaBarra = ap.barra === "solida" ? "bg-painel" : "bg-painel/75 backdrop-blur";
  const dock = (
    <div className={estreita ? "order-3 shrink-0" : "order-3 flex shrink-0 justify-center px-3 pb-3 pt-1"}>
      <nav aria-label="Seções" className={estreita ? `flex overflow-x-auto border-t border-borda ${fundoDaBarra}` : `rolagem flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-texto/15 ${fundoDaBarra} p-1.5 shadow-2xl shadow-black/30`}>
        {ferramentas}
        {!estreita && <span aria-hidden className="mx-1 h-8 w-px shrink-0 bg-borda" />}
        {noDock.map(botao)}
      </nav>
    </div>
  );
  const achados = APPS.filter((a) => a.rotulo.toLowerCase().includes(busca.trim().toLowerCase()));

  return (
    <div ref={raiz} className="ceu relative flex h-full flex-col">
      <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-3">
        <div className="flex min-w-0 items-center gap-2">
          {tela.w >= 380 && <Logo tam={36} />}
          <button aria-label="Abrir menu" aria-expanded={menu} title="Menu" onClick={() => { setGrade(false); setMenu((m) => !m); }} className="grid h-10 w-11 shrink-0 place-items-center rounded-xl border border-texto/15 bg-painel text-texto"><IconeMenu tam={22} /></button>
          {tela.w >= 1100 && <b className="truncate text-sm">DeepNux</b>}
        </div>
        <Ilha apps={APPS} abrirApp={abrirApp} compacta={ap.pixo === "compacto" || ap.cena === "foco"} animado={ap.pixoAnimado && !ap.leve} />
        <div className={NO_LINUX ? "flex min-w-0 flex-col items-end justify-center gap-1 text-xs text-suave" : "flex min-w-0 items-center justify-end gap-2 text-xs text-suave"}>
         <div className="flex min-w-0 items-center justify-end gap-2">
          {!NO_LINUX && tela.w >= 1200 && <Faixa />}
          {tela.w >= 360 && <button onClick={() => alternarCheia()} aria-label={cheia ? "Sair da tela cheia" : "Tela cheia"} aria-pressed={cheia} title={cheia ? "Sair da tela cheia (F11)" : "Tela cheia (F11)"} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-borda text-texto"><IconeTelaCheia cheia={cheia} /></button>}
          {!estreita && <time dateTime={agora.toISOString()} className="mono shrink-0">{dataEHora(agora, tela.w < 1100)}</time>}
          {tela.w >= 1280 && <span className="max-w-[10vw] truncate text-texto" title={usuario}>{usuario}{admin ? " · admin" : ""}</span>}
         </div>
         {NO_LINUX && tela.w >= 640 && <Faixa miudo />}
        </div>
      </header>
      {NO_LINUX && tela.w < 640 && <div className="flex shrink-0 justify-end px-2 pb-1"><Faixa miudo /></div>}
      {!NO_LINUX && tela.w < 1200 && <div className="flex shrink-0 justify-center px-2 pb-1"><Faixa /></div>}
      <div className="flex min-h-0 flex-1 flex-col">
        <div ref={areaRef} className="relative order-1 min-h-0 min-w-0 flex-1 overflow-hidden">
          <section aria-label="Mesa de trabalho" className="rolagem absolute inset-0 overflow-y-auto p-5" style={{ zIndex: 0 }}>
            {ap.papel === "banner" && ap.cena !== "foco" && <img src={banner} alt="DeepNux, Vetorial Tech" className="marca-banner mx-auto mb-2 max-h-[34vh] w-full max-w-xl object-contain" />}
            <p className="mb-3 text-center text-sm text-suave">Mesa de trabalho · toque num atalho para abrir</p>
            <div role="radiogroup" aria-label="Cena" className="mb-4 flex flex-wrap justify-center gap-2">
              {CENAS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={ap.cena === x.id} onClick={() => mudar((v) => ({ ...v, cena: x.id }))} className={`min-h-9 rounded-full border px-4 text-xs ${ap.cena === x.id ? "border-neon bg-neon font-bold text-fundo" : "border-borda bg-painel/70 text-texto"}`}>{x.rotulo}</button>)}
            </div>
            <div className="mx-auto grid max-w-3xl content-start justify-center gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(92px, 130px))" }}>
              {naMesa(ap, ids).map(porId).map((a) => (
                <button key={a.id} aria-label={`Abrir ${a.rotulo}`} onClick={() => abrirApp(a.id)}
                  className="relative flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl border border-borda bg-painel/70 px-1 py-3 text-xs text-texto hover:border-neon/60">
                  <span className="text-neon"><IconeApp id={a.id} tam={34} /></span>
                  <span className="max-w-full truncate px-1">{a.rotulo}</span>
                  {abertas(lista, a.id) && <span aria-hidden className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-neon" />}
                </button>
              ))}
            </div>
          </section>
          {grade && (
            <div role="dialog" aria-label="Aplicativos" className="rolagem absolute inset-0 overflow-y-auto bg-fundo/95 p-5 backdrop-blur" style={{ zIndex: 9000 }}>
              <div className="mb-4 flex items-center justify-between"><b>Aplicativos</b><button onClick={() => setGrade(false)} className="min-h-9 rounded-xl border border-borda px-3 text-sm">Fechar</button></div>
              <input ref={campoBusca} value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && achados[0]) abrirApp(achados[0].id); if (e.key === "Escape") setGrade(false); }} aria-label="Buscar aplicativo" placeholder="Buscar aplicativo" autoComplete="off" className="mb-4 min-h-11 w-full rounded-full border border-borda bg-painel px-4 text-sm outline-none focus:border-neon" />
              <div className="grid content-start gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))" }}>
                {achados.map((a) => (
                  <button key={a.id} aria-label={`Abrir ${a.rotulo}`} onClick={() => abrirApp(a.id)} className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl border border-borda bg-painel px-1 py-3 text-xs hover:border-neon/60">
                    <span className="text-neon"><IconeApp id={a.id} tam={34} /></span><span className="max-w-full truncate px-1">{a.rotulo}</span>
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
                className={`absolute flex flex-col overflow-hidden bg-painel ${cheia ? "" : `rounded-xl border shadow-2xl shadow-black/50 ${foco ? "border-neon/60" : "border-borda"}`}`}>
                {!estreita && (
                  <div onPointerDown={(e) => arrastar(j.id, e)} onDoubleClick={() => setLista((l) => alternarMaximizada(l, j.id))}
                    className="flex h-10 shrink-0 cursor-grab touch-none select-none items-center gap-3 border-b border-borda bg-fundo px-3 active:cursor-grabbing">
                    {/* barra no formato do Linux Mint: título no centro; minimizar, maximizar e fechar à direita */}
                    <span aria-hidden className="w-[92px] shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-center text-sm font-bold text-texto">{rotuloDe(j.id)}</span>
                    <div className="flex w-[92px] shrink-0 items-center justify-end gap-1">
                      <button aria-label={`Minimizar ${rotuloDe(j.id)}`} title="Minimizar" onClick={() => setLista((l) => minimizar(l, j.id))} className="grid h-7 w-7 place-items-center rounded-full text-texto hover:bg-texto/10"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h8" /></svg></button>
                      <button aria-label={`${j.max ? "Restaurar" : "Maximizar"} ${rotuloDe(j.id)}`} title={j.max ? "Restaurar" : "Maximizar"} onClick={() => setLista((l) => alternarMaximizada(l, j.id))} className="grid h-7 w-7 place-items-center rounded-full text-texto hover:bg-texto/10"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 3.5h3v3M12.5 3.5L9 7M6.5 12.5h-3v-3M3.5 12.5L7 9" /></svg></button>
                      <button aria-label={`Fechar ${rotuloDe(j.id)}`} title="Fechar" onClick={() => setLista((l) => fechar(l, j.id))} className="grid h-7 w-7 place-items-center rounded-full"><span className="grid h-6 w-6 place-items-center rounded-full bg-neon text-fundo"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg></span></button>
                    </div>
                  </div>
                )}
                <div className="rolagem min-h-0 flex-1 overflow-y-auto p-4 md:p-6">{renderizar(j.id, abrirApp)}</div>
              </section>
            );
          })}
        </div>
        {dock}
      </div>
      {menu && <Menu apps={APPS} abrirApp={abrirApp} fechar={() => setMenu(false)} leve={ap.leve} alternarLeve={alternarLeve} abrirEstudio={(aba: AbaDoEstudio) => { irParaAba(aba); abrirApp("estudio"); }} cheia={cheia} alternarCheia={() => alternarCheia()} usuario={usuario} />}
    </div>
  );
}
