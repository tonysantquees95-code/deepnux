// Menu da suíte (☰): configurações, personalização e outras ferramentas. A barra de baixo fica só com os apps.
import { useEffect, useState } from "react";
import { Logo } from "../logo";
import { IconeApp } from "../icones";
import { NOVIDADES } from "../novidades";
import { Tour } from "./Apresentacao";
import { Novidades } from "./Novidades";
import { FeedbackDoApp } from "./FeedbackDoApp";
import type { IdApp } from "../janelas";
import type { AbaDoEstudio } from "../estiloAtual";

type Extra = null | "tour" | "novidades" | "feedback";
interface Props { apps: readonly { id: IdApp; rotulo: string }[]; abrirApp: (id: IdApp) => void; fechar: () => void; leve: boolean; alternarLeve: () => void; cheia: boolean; alternarCheia: () => void; usuario: string; abrirEstudio: (aba: AbaDoEstudio) => void }

export function Menu({ apps, abrirApp, fechar, leve, alternarLeve, cheia, alternarCheia, usuario, abrirEstudio }: Props) {
  const [extra, setExtra] = useState<Extra>(null);
  const [filtro, setFiltro] = useState("");
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fechar]);
  const item = "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm hover:bg-texto/10";
  const chave = (ligada: boolean) => <span aria-hidden className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${ligada ? "border-neon bg-neon text-fundo" : "border-borda text-suave"}`}>{ligada ? "LIGADO" : "DESLIGADO"}</span>;
  const passa = (r: string) => r.toLowerCase().includes(filtro.trim().toLowerCase());
  const grupo = (titulo: string, itens: [string, React.ReactNode][]) => {
    const v = itens.filter(([r]) => passa(r));
    return v.length ? <div className="space-y-1.5"><h2 className="px-3 pt-2 text-[11px] font-bold uppercase tracking-widest text-suave">{titulo}</h2>{v.map(([, n]) => n)}</div> : null;
  };
  const acao = (rotulo: string, fazer: () => void, fim?: React.ReactNode, ligada?: boolean): [string, React.ReactNode] =>
    [rotulo, <button key={rotulo} type="button" aria-pressed={ligada} onClick={fazer} className={item}><span>{rotulo}</span>{fim ?? <span aria-hidden className="text-suave">›</span>}</button>];
  return (
    <>
      <div className="absolute inset-0 flex p-2" style={{ zIndex: 9200 }}>
        <button type="button" aria-label="Fechar o menu" onClick={fechar} className="absolute inset-0 bg-black/60" />
        <div role="dialog" aria-label="Menu" className="relative flex w-72 max-w-full flex-col gap-2 overflow-hidden rounded-3xl border border-texto/15 bg-painel p-3">
          <div className="flex items-center gap-3"><Logo tam={36} /><div className="min-w-0 flex-1"><b className="block text-sm">DeepNux</b><span className="block text-xs text-suave">Vetorial Tech</span></div><button type="button" onClick={fechar} className="min-h-9 rounded-xl border border-borda px-3 text-sm">Fechar</button></div>
          <input value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Ir para" placeholder="Ir para…" autoComplete="off" className="min-h-10 w-full shrink-0 rounded-full border border-borda bg-fundo px-4 text-sm outline-none focus:border-neon" />
          <nav aria-label="Menu" className="rolagem min-h-0 flex-1 space-y-2 overflow-y-auto">
            {grupo("Configurações", apps.filter((a) => a.id === "ajustes").map((a) => [a.rotulo, <button key={a.id} type="button" aria-label={a.rotulo} onClick={() => abrirApp(a.id)} className={item}><span className="flex items-center gap-3"><IconeApp id={a.id} tam={20} />{a.rotulo}</span><span aria-hidden className="text-suave">›</span></button>]))}
            {grupo("Personalização", [acao("Estúdio", () => abrirEstudio("temas")), acao("Ilha e Pixo", () => abrirEstudio("pixo")), acao("Barra de baixo", () => abrirEstudio("barra")), acao("Cenas", () => abrirEstudio("cenas")), acao("Usar a tela inteira", alternarCheia, chave(cheia), cheia)])}
            {grupo("Outras ferramentas", [acao("Modo leve", alternarLeve, chave(leve), leve), acao("Desempenho", () => abrirEstudio("desempenho")), acao("Como o DeepNux funciona", () => setExtra("tour")), acao("O que há de novo", () => setExtra("novidades")), acao("Enviar feedback ou reportar um erro", () => setExtra("feedback"))])}
          </nav>
          <p className="truncate border-t border-borda px-1 pt-2 text-xs text-suave" title={usuario}>{usuario}</p>
        </div>
      </div>
      {extra === "tour" && <div className="fixed inset-0 bg-fundo p-5" style={{ zIndex: 9600 }}><div className="mx-auto flex h-full max-w-lg flex-col"><Tour aoTerminar={() => setExtra(null)} aoFechar={() => setExtra(null)} rotuloFinal="Fechar" /></div></div>}
      {extra === "novidades" && <div className="relative" style={{ zIndex: 9600 }}><Novidades itens={[...NOVIDADES].reverse()} aoFechar={() => setExtra(null)} /></div>}
      {extra === "feedback" && <div className="relative" style={{ zIndex: 9600 }}><FeedbackDoApp aoFechar={() => setExtra(null)} /></div>}
    </>
  );
}
