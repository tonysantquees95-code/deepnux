// Meus apps (Linux): instala, atualiza e abre os apps da suíte. A versão e o instalador vêm do servidor do Painel Dev.
import { useCallback, useEffect, useRef, useState } from "react";
import { tamanhoLegivel } from "../github";
import type { IdApp } from "../janelas";
import { IconeDoProjeto } from "../marca/IconeDoProjeto";
import { APPS_LINUX, comandoDeInstalar, estadoDoApp, numeros, procurar, type AppDoLinux, type Publicada } from "../meusapps";
import { mandarAoTerminal } from "../pixoBus";
import { ponte } from "../ponte";
import { nomeBonito } from "../suite";

type Achado = Publicada | null | "falhou";

export function MeusApps({ abrirApp }: { abrirApp: (id: IdApp) => void }) {
  const [instalados, setInstalados] = useState<Record<string, string> | null>(null);
  const [versoes, setVersoes] = useState<Record<string, Achado>>({});
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState("");
  /** Apps cuja instalação está no Terminal: confere de tempos em tempos até a versão mudar. */
  const [indo, setIndo] = useState<string[]>([]);
  const caixa = useRef<HTMLDivElement>(null);

  const olhar = useCallback(async () => {
    try { setInstalados(Object.fromEntries(await ponte.appsInstalados())); } catch (e) { setErro(String(e)); setInstalados((i) => i ?? {}); }
  }, []);
  const ler = useCallback(async (agora: boolean) => {
    setLendo(true); setErro("");
    await Promise.all([olhar(), ...APPS_LINUX.map(async (a) => { const v = await procurar(a, agora).catch(() => "falhou" as const); setVersoes((x) => ({ ...x, [a.repo]: v })); })]);
    setLendo(false);
  }, [olhar]);
  useEffect(() => { void ler(false); const v = () => void olhar(); window.addEventListener("focus", v); return () => window.removeEventListener("focus", v); }, [ler, olhar]);
  useEffect(() => {
    if (!indo.length) return;
    // só enquanto a janela está à vista: escondida, não gasta o computador
    const t = window.setInterval(() => { if (caixa.current?.offsetParent) void olhar(); }, 5000);
    return () => window.clearInterval(t);
  }, [indo.length, olhar]);
  useEffect(() => { setIndo((l) => l.filter((r) => { const a = APPS_LINUX.find((x) => x.repo === r)!, v = versoes[r]; return !v || v === "falhou" || estadoDoApp(instalados?.[a.pacote], v) !== "abrir"; })); }, [instalados, versoes]);

  const instalar = async (a: AppDoLinux) => {
    setErro("");
    try {
      const v = await procurar(a, true); // versão e código do arquivo na hora de instalar
      if (!v) throw new Error("Não achei o instalador publicado desse app.");
      setVersoes((x) => ({ ...x, [a.repo]: v }));
      setIndo((l) => [...new Set([...l, a.repo])]);
      abrirApp("terminal");
      await mandarAoTerminal(comandoDeInstalar(v), { titulo: `Instalar ${nomeBonito(a.repo)}` });
    } catch (e) { setErro(e instanceof Error ? e.message : String(e)); }
  };
  const abrir = (a: AppDoLinux) => { setErro(""); ponte.appAbrir(a.pacote).catch((e) => setErro(String(e))); };

  return (
    <div ref={caixa} className="@container space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl">Meus apps</h1><p className="text-sm text-suave">Instale e atualize sem sair do DeepNux. A senha é pedida no Terminal.</p></div>
        <button type="button" disabled={lendo} onClick={() => void ler(true)} className="min-h-11 rounded-xl bg-painel2 px-4 text-sm disabled:opacity-50">{lendo ? "Procurando…" : "Procurar atualizações"}</button>
      </div>
      {erro && <p role="alert" className="rounded-xl bg-fundo p-3 text-sm text-erro">{erro}</p>}
      <ul className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-3">
        {APPS_LINUX.map((a) => {
          const nome = nomeBonito(a.repo), v = versoes[a.repo], tem = instalados?.[a.pacote], pub = v && v !== "falhou" ? v : null;
          const estado = estadoDoApp(tem, pub), esperando = indo.includes(a.repo) && estado !== "abrir";
          const linha = instalados === null || v === undefined ? "Conferindo…"
            : estado === "atualizar" ? `Você tem a ${numeros(tem!)}. Saiu a ${pub!.versao}.`
            : tem ? (pub ? `Em dia, versão ${numeros(tem)}` : `Versão ${numeros(tem)}. Não consegui ver se há outra.`)
            : pub ? `Versão ${pub.versao}${pub.tamanho ? `, ${tamanhoLegivel(pub.tamanho)}` : ""}` : v === "falhou" ? "Sem resposta agora" : "Sem instalador para Linux";
          return (
            <li key={a.repo} aria-label={nome} className="flex flex-col gap-3 rounded-xl bg-painel2 p-3.5">
              <div className="flex items-center gap-3"><IconeDoProjeto repo={a.repo} tam={50} /><div className="min-w-0"><b className="block truncate text-sm">{nome}</b><span className="block text-xs text-suave">{a.texto}</span></div></div>
              <p className={`text-xs ${estado === "atualizar" ? "font-semibold text-aviso" : "text-suave"}`}>{esperando ? "Siga no Terminal: digite a sua senha se pedir." : linha}</p>
              {estado === "abrir"
                ? <button type="button" onClick={() => abrir(a)} aria-label={`Abrir ${nome}`} className="mt-auto min-h-11 rounded-lg bg-painel text-sm font-semibold">Abrir</button>
                : <button type="button" disabled={!pub} onClick={() => void instalar(a)} aria-label={`${estado === "atualizar" ? "Atualizar" : "Instalar"} ${nome}`} className="mt-auto min-h-11 rounded-lg bg-neon text-sm font-bold text-fundo disabled:opacity-40">{esperando ? "Abrir no Terminal de novo" : estado === "atualizar" ? "Atualizar" : "Instalar"}</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
