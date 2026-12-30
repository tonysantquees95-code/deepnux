import { useEffect, useRef, useState } from "react";
import { linkPedido, PAINEL_OFICIAL } from "../painelOficial";
import { ponte } from "../ponte";

/** A janela Painel Dev: o mesmo painel do celular. Builds e versões ficam nele e na mesa, sem outra lista aqui. */
export function PainelOficial() {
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
  return (
    <div className="flex h-full min-h-[70vh] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-[1_1_220px] text-sm text-suave">O mesmo painel do celular, com os builds, os links e os instaladores.</p>
        <button type="button" onClick={() => setVolta((v) => v + 1)} className="min-h-10 rounded-lg bg-painel2 px-4 text-sm">Recarregar</button>
        <button type="button" onClick={() => void ponte.abrirLink(PAINEL_OFICIAL.split("?")[0]!).catch((x) => setErro(String(x)))} className="min-h-10 rounded-lg bg-painel2 px-4 text-sm">Abrir no navegador</button>
      </div>
      {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
      <iframe key={volta} ref={moldura} title="Painel Dev oficial" src={PAINEL_OFICIAL} allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
        className="min-h-0 w-full flex-1 rounded-2xl border border-borda bg-black" />
    </div>
  );
}
