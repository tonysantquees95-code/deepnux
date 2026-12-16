import { useEffect, useRef, useState } from "react";
import { linkPedido, PAINEL_OFICIAL } from "../painelOficial";
import { ponte } from "../ponte";

/** A janela Painel Dev: o painel oficial (padrão) e, na outra aba, os builds e testes feitos neste computador. */
export function PainelOficial({ children }: { children: React.ReactNode }) {
  const [aba, setAba] = useState<"painel" | "builds">("painel");
  const [volta, setVolta] = useState(0);
  const [erro, setErro] = useState("");
  const moldura = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.source !== moldura.current?.contentWindow) return;
      const url = linkPedido(e.origin, e.data);
      if (url) { setErro(""); void ponte.abrirLink(url).catch((x) => setErro(`Não consegui abrir o link: ${String(x)}`)); }
    };
    window.addEventListener("message", ouvir);
    return () => window.removeEventListener("message", ouvir);
  }, []);
  const opcao = (id: typeof aba, rotulo: string) => (
    <button type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}
      className={`min-h-9 rounded-full border px-4 text-xs ${aba === id ? "border-neon bg-neon font-bold text-fundo" : "border-borda text-texto"}`}>{rotulo}</button>
  );
  return (
    <div className="flex h-full min-h-[70vh] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Painel Dev" className="flex flex-1 gap-2">{opcao("painel", "Painel Dev")}{opcao("builds", "Builds e testes")}</div>
        {aba === "painel" && <>
          <button type="button" onClick={() => setVolta((v) => v + 1)} className="min-h-9 rounded-xl border border-borda px-3 text-xs">Recarregar</button>
          <button type="button" onClick={() => void ponte.abrirLink(PAINEL_OFICIAL.split("?")[0]!).catch((x) => setErro(String(x)))} className="min-h-9 rounded-xl border border-borda px-3 text-xs">Abrir no navegador</button>
        </>}
      </div>
      {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
      {/* fica montado ao trocar de aba, para não recarregar nem perder o que estava sendo feito */}
      <iframe key={volta} ref={moldura} title="Painel Dev oficial" src={PAINEL_OFICIAL} allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
        className={`min-h-0 w-full flex-1 rounded-2xl border border-borda bg-black ${aba === "painel" ? "" : "hidden"}`} />
      {aba === "builds" && <div className="rolagem min-h-0 flex-1 overflow-y-auto">{children}</div>}
    </div>
  );
}
