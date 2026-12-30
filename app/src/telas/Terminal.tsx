// Terminal com abas. No Linux é o deste computador; no Windows, o do laboratório isolado. Cada aba é uma sessão separada.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Terminal as Xterm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { laboratorios, type Laboratorio } from "../laboratorio";
import { ponte } from "../ponte";
import { ESTE_COMPUTADOR, NO_LINUX } from "../sistema";
import { IconeAcao } from "../icones";
import { abaAVista, ouvirPixo, pegarFila, temPendente } from "../pixoBus";

interface Aba { id: number; titulo: string; lab: string; projeto: string; linha: string; estado: "ligando" | "ligada" | "encerrada" }
/** Igual a MAXIMO_DE_ABAS em terminal.rs. */
const MAXIMO = 8;
/** O número da aba nunca se repete, nem fechando e abrindo a janela: saída atrasada não cai na aba errada. */
let proxima = 1;

const CORES = { background: "#05080b", foreground: "#e8f0fb", cursor: "#29d8ff", selectionBackground: "#1c2a3d", black: "#05080b", brightBlack: "#8ea3bd", cyan: "#2dd4bf", brightCyan: "#22d3ee", blue: "#6d7bff", brightBlue: "#8b96ff", green: "#3ddc97", yellow: "#ffc24d", red: "#ff6b81" };

/** Uma aba: cria o terminal ao aparecer, acompanha o tamanho da janela e encerra a sessão ao sair. */
function Tela({ aba, visivel, telas, aoLigar, aoFalhar }: { aba: Aba; visivel: boolean; telas: RefObject<Map<number, Xterm>>; aoLigar: (id: number) => void; aoFalhar: (id: number, motivo: string) => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const ajuste = useRef<FitAddon | null>(null);
  useEffect(() => {
    const t = new Xterm({ fontFamily: 'ui-monospace, "Cascadia Code", "DejaVu Sans Mono", Consolas, monospace', fontSize: 14, cursorBlink: true, scrollback: 3000, theme: CORES });
    const f = new FitAddon();
    t.loadAddon(f); t.open(caixa.current!); ajuste.current = f;
    try { f.fit(); } catch { /* sem tamanho ainda */ }
    telas.current.set(aba.id, t);
    let viva = true, espera = 0, ligada = false, ultimo = "";
    t.onData((d) => { void ponte.terminalEscrever(aba.id, d).catch(() => {}); });
    const tamanho = () => {
      if (!caixa.current?.offsetParent) return;
      try { f.fit(); } catch { return; }
      const c = Math.min(400, Math.max(20, t.cols)), l = Math.min(200, Math.max(5, t.rows)), chave = `${c}x${l}`;
      if (ligada && chave !== ultimo) { ultimo = chave; void ponte.terminalTamanho(aba.id, c, l).catch(() => {}); }
    };
    const o = new ResizeObserver(() => { window.clearTimeout(espera); espera = window.setTimeout(tamanho, 120); });
    o.observe(caixa.current!);
    const c = Math.min(400, Math.max(20, t.cols)), l = Math.min(200, Math.max(5, t.rows));
    ponte.terminalAbrir(aba.id, aba.lab, aba.projeto, c, l).then(async () => {
      if (!viva) { void ponte.terminalFechar(aba.id).catch(() => {}); return; } // fechou enquanto ligava
      ligada = true; ultimo = `${c}x${l}`; tamanho(); aoLigar(aba.id);
      if (aba.linha) await ponte.terminalEscrever(aba.id, `${aba.linha}\r`);
      t.focus();
    }).catch((e) => { if (viva) aoFalhar(aba.id, String(e)); });
    return () => { viva = false; window.clearTimeout(espera); o.disconnect(); telas.current.delete(aba.id); t.dispose(); void ponte.terminalFechar(aba.id).catch(() => {}); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (visivel) { try { ajuste.current?.fit(); } catch { /* ainda sem tamanho */ } telas.current.get(aba.id)?.focus(); } }, [visivel, aba.id, telas]);
  return <div ref={caixa} role="tabpanel" aria-label={`Tela do terminal ${aba.titulo}`} hidden={!visivel} className="absolute inset-0 overflow-hidden p-2" />;
}

export function Terminal() {
  const [labs, setLabs] = useState<Laboratorio[] | null>(() => (NO_LINUX ? [{ nome: ESTE_COMPUTADOR, completo: ESTE_COMPUTADOR, estado: "Running" } as Laboratorio] : null));
  const [escolhido, setEscolhido] = useState(NO_LINUX ? ESTE_COMPUTADOR : "");
  const [abas, setAbas] = useState<Aba[]>([]);
  const [atual, setAtual] = useState(0);
  const [ouvindo, setOuvindo] = useState(false);
  const [erro, setErro] = useState("");
  const telas = useRef(new Map<number, Xterm>());
  const quantas = useRef(0);
  quantas.current = abas.length;

  useEffect(() => {
    if (!NO_LINUX) ponte.estadoWsl().then((e) => {
      const l = laboratorios(e.distros);
      setLabs(l); setEscolhido((x) => x || (l.find((a) => a.nome === "principal") ?? l[0])?.nome || "");
    }).catch(() => setLabs([]));
    let parar: (() => void) | undefined, saiu = false;
    void ponte.terminalOuvir((id, b) => telas.current.get(id)?.write(b), (id) => {
      telas.current.get(id)?.write("\r\n\x1b[90m[terminal encerrado]\x1b[0m\r\n");
      setAbas((l) => l.map((a) => (a.id === id ? { ...a, estado: "encerrada" } : a)));
    }).then((p) => { if (saiu) p(); else { parar = p; setOuvindo(true); } }).catch((e) => setErro(String(e)));
    return () => { saiu = true; parar?.(); pegarFila(); abaAVista(null, null); };
  }, []);

  const nova = useCallback((lab: string, pedido?: { linha: string; titulo: string; projeto: string }) => {
    setErro("");
    if (quantas.current >= MAXIMO) { setErro(`São no máximo ${MAXIMO} abas. Feche uma antes de abrir outra.`); return; }
    quantas.current++;
    const id = proxima++;
    setAbas((l) => {
      const base = pedido?.titulo || (NO_LINUX ? "Terminal" : lab);
      let titulo = base; // nomes diferentes, para saber qual é qual
      for (let n = 2; l.some((a) => a.titulo === titulo); n++) titulo = `${base} ${n}`;
      return [...l, { id, titulo, lab, projeto: pedido?.projeto ?? "", linha: pedido?.linha ?? "", estado: "ligando" }];
    });
    setAtual(id);
  }, []);
  const fechar = (id: number) => {
    const i = abas.findIndex((a) => a.id === id), resto = abas.filter((a) => a.id !== id);
    setAbas(resto);
    if (atual === id) setAtual(resto[Math.min(i, resto.length - 1)]?.id ?? 0);
  };

  // pedidos de outras telas (Pixo, Projetos, Meus apps): cada um abre a sua aba. No Linux a primeira aba já abre sozinha.
  const abriu = useRef(false);
  useEffect(() => {
    if (!ouvindo || !labs) return;
    if (!labs.length) { pegarFila(); return; }
    if (!escolhido) return;
    const atender = () => { for (const p of pegarFila()) nova(escolhido, p); };
    if (NO_LINUX && !abriu.current && !temPendente()) nova(escolhido);
    abriu.current = true;
    atender();
    return ouvirPixo(() => { if (temPendente()) atender(); });
  }, [ouvindo, labs, escolhido, nova]);
  // o Pixo escreve na aba ligada que a pessoa está vendo
  const naTela = abas.find((a) => a.id === atual);
  const viva = naTela?.estado === "ligada" ? naTela.id : null;
  const labDaAba = naTela?.lab ?? null;
  useEffect(() => { abaAVista(viva, labDaAba); }, [viva, labDaAba]);

  const aoLigar = useCallback((id: number) => setAbas((l) => l.map((a) => (a.id === id ? { ...a, estado: "ligada" } : a))), []);
  const aoFalhar = useCallback((id: number, motivo: string) => { setErro(motivo); setAbas((l) => l.filter((a) => a.id !== id)); setAtual((x) => (x === id ? 0 : x)); }, []);
  // Ctrl+U limpa a linha (tocar duas vezes não repete o comando) e o foco volta ao terminal, para o Enter não apertar o botão de novo
  const escrever = (texto: string) => { if (viva === null) return; void ponte.terminalEscrever(viva, `\x15${texto}`); telas.current.get(viva)?.focus(); };
  const botao = "min-h-10 rounded-lg bg-painel2 px-3.5 text-sm disabled:opacity-40";
  return (
    <div className="flex h-full min-h-[340px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="sr-only">Terminal</h1>
        <p className="min-w-0 flex-[1_1_260px] text-xs text-suave">{NO_LINUX ? "O terminal deste computador, com o seu usuário. O que rodar aqui mexe nos seus arquivos de verdade." : "O Linux do laboratório numa janela do DeepNux. Não enxerga os arquivos do Windows."}</p>
        {abas.length > 0 && <div className="flex flex-wrap gap-2">
          <button type="button" disabled={viva === null} onClick={() => escrever("claude\r")} className={botao}>Abrir o Claude</button>
          {NO_LINUX && <button type="button" disabled={viva === null} onClick={() => escrever("curl -fsSL https://claude.ai/install.sh | bash")} className={botao} title="Escreve o comando oficial; aperte Enter para confirmar">Instalar o Claude</button>}
        </div>}
      </div>
      {labs && labs.length === 0 && <p className="rounded-xl bg-fundo p-4 text-sm text-suave">Você ainda não tem um laboratório. Crie o laboratório principal na janela Laboratório.</p>}
      {!NO_LINUX && labs && labs.length > 0 && (
        <div role="radiogroup" aria-label="Laboratório" className="flex flex-wrap gap-2">
          {labs.map((l) => <button key={l.nome} type="button" role="radio" aria-checked={escolhido === l.nome} onClick={() => setEscolhido(l.nome)} className={`min-h-11 rounded-xl px-4 text-sm ${escolhido === l.nome ? "bg-neon font-bold text-fundo" : "bg-painel2"}`}>{l.nome}</button>)}
        </div>
      )}
      {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
      {labs && labs.length > 0 && !abas.length && <div><button type="button" disabled={!ouvindo || !escolhido} onClick={() => nova(escolhido)} className="min-h-11 rounded-xl bg-neon px-5 text-sm font-bold text-fundo disabled:opacity-40">Conectar</button></div>}
      {abas.length > 0 && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-[#05080b] text-[#eaf1fa]">
          <div className="flex shrink-0 items-end gap-1 overflow-x-auto bg-[#0f161e] px-2 pt-2">
            <div role="tablist" aria-label="Abas do terminal" className="flex gap-1">
              {abas.map((a) => (
                <div key={a.id} className={`flex shrink-0 items-center rounded-t-lg ${a.id === atual ? "bg-[#05080b] shadow-[inset_0_2px_var(--color-neon)]" : "text-[#9fb1c6]"}`}>
                  <button type="button" role="tab" aria-selected={a.id === atual} onClick={() => setAtual(a.id)} className={`max-w-[180px] min-h-10 truncate pl-3.5 text-sm ${a.id === atual ? "font-bold" : ""}`}>{a.titulo}{a.estado === "encerrada" ? " (encerrada)" : ""}</button>
                  <button type="button" onClick={() => fechar(a.id)} aria-label={`Fechar a aba ${a.titulo}`} title="Fechar a aba" className="grid h-10 w-9 place-items-center"><IconeAcao nome="fechar" tam={15} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => nova(escolhido)} title="Nova aba" aria-label="Nova aba" className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm text-[#9fb1c6]"><IconeAcao nome="mais" tam={16} /><span className="hidden sm:inline">Nova aba</span></button>
          </div>
          <div className="relative min-h-0 flex-1">{abas.map((a) => <Tela key={a.id} aba={a} visivel={a.id === atual} telas={telas} aoLigar={aoLigar} aoFalhar={aoFalhar} />)}</div>
        </div>
      )}
    </div>
  );
}
