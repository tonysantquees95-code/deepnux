// Projetos: o que está no GitHub, pelo mesmo servidor do Painel Dev. No Linux dá para baixar uma cópia, trabalhar nela e enviar de volta.
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { pedirAoClaude } from "../claudeBus";
import { atualizar, baixar, enviar, lerCopias, useCopias } from "../copias";
import { faltaEnviar, frase, juntar, type Copia, type Linha } from "../forge";
import { faltaLigarGitHub, LIGAR_GITHUB, tempoRelativo } from "../github";
import { IconeAcao, IconeApp } from "../icones";
import type { IdApp } from "../janelas";
import { IconeDoProjeto } from "../marca/IconeDoProjeto";
import { recarregar, useNuvem } from "../nuvem";
import { mandarAoTerminal } from "../pixoBus";
import { ponte, type Mudancas } from "../ponte";
import { NO_LINUX } from "../sistema";
import { nomeBonito } from "../suite";

const FAZENDO = { baixando: "Baixando para o computador", enviando: "Enviando ao GitHub", atualizando: "Buscando o que mudou" };
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Entrar na conta do GitHub é uma vez só por computador, no programa oficial dele, dentro do Terminal. */
const ligarGitHub = (abrirApp: (id: IdApp) => void) => { abrirApp("terminal"); void mandarAoTerminal(LIGAR_GITHUB, { titulo: "Ligar o GitHub" }); };

/** O que deu errado e, quando falta ligar o GitHub, o botão que resolve. */
export function ErroDeProjeto({ erro, abrirApp, fundo = "bg-fundo", antes }: { erro: string; abrirApp: (id: IdApp) => void; fundo?: string; antes?: () => void }) {
  return (
    <div className={`space-y-2 rounded-xl p-3 text-sm ${fundo}`}>
      <p role="alert" className="text-erro">{erro}</p>
      {NO_LINUX && faltaLigarGitHub(erro) && <>
        <p className="text-suave">É uma vez só neste computador: o Terminal mostra um código, e você confirma na página do GitHub que abre no navegador. Depois, tente de novo aqui.</p>
        <button type="button" onClick={() => { antes?.(); ligarGitHub(abrirApp); }} className="min-h-11 rounded-lg bg-neon px-4 font-bold text-fundo">Ligar o GitHub</button>
      </>}
    </div>
  );
}

/** Uma linha por projeto, com as ações ao lado. `aoErro` recebe o que deu errado, em português. */
export function ListaDeProjetos({ linhas, abrirApp, aoErro }: { linhas: Linha[]; abrirApp: (id: IdApp) => void; aoErro: (t: string) => void }) {
  const { ocupados } = useCopias();
  const [envio, setEnvio] = useState<Copia | null>(null);
  /** O Claude precisa da cópia: baixa se não houver; se houver e estiver limpa, traz o que mudou no GitHub antes de abrir. */
  const trabalhar = async (l: Linha) => {
    aoErro("");
    try {
      let c = l.copia;
      if (!c) c = await baixar(l.completo);
      else if (c.origem && !faltaEnviar(c)) c = await atualizar(c).catch((e) => { aoErro(`Abri a cópia daqui como está. ${mensagem(e)}`); return c!; });
      pedirAoClaude({ projeto: c.pasta });
      abrirApp("claude");
    } catch (e) { aoErro(mensagem(e)); }
  };
  const tentar = (f: Promise<unknown>) => { aoErro(""); f.catch((e) => aoErro(mensagem(e))); };
  const acao = "flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg bg-painel2 px-2.5 text-xs text-texto hover:bg-texto/15 disabled:opacity-45 @2xl:w-10 @2xl:px-0";
  const nome = "@2xl:hidden";
  return (
    <div className="@container">
      <ul className="divide-y divide-borda">
        {linhas.map((l) => {
          const titulo = nomeBonito(l.nome), chave = l.completo || l.nome, fazendo = ocupados[chave], c = l.copia;
          return (
            <li key={chave} className="flex flex-col gap-2 py-2.5 @2xl:flex-row @2xl:items-center @2xl:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <IconeDoProjeto repo={l.completo || l.nome} />
                <div className="min-w-0">
                  <b className="block truncate text-sm">{titulo}</b>
                  <span className="block truncate text-xs text-suave">{!l.completo ? "Só neste computador" : l.quando ? `Mudou ${tempoRelativo(l.quando)} no GitHub` : "No GitHub"}</span>
                  {fazendo ? <span role="status" className="block truncate text-xs font-semibold text-aviso">{FAZENDO[fazendo]}…</span>
                    : c && <span className={`block truncate text-xs font-semibold ${faltaEnviar(c) || c.atras ? "text-aviso" : "text-ok"}`}>{frase(c)}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 @2xl:shrink-0 @2xl:flex-nowrap">
                {NO_LINUX && <button type="button" disabled={!!fazendo} onClick={() => void trabalhar(l)} title="Trabalhar com o Claude" aria-label={`Trabalhar com o Claude em ${titulo}`} className={acao}><IconeApp id="claude" tam={20} /><span className={nome}>Claude</span></button>}
                {l.completo && <button type="button" onClick={() => void ponte.abrirLink(`https://github.com/${l.completo}`)} title="Ver no GitHub" aria-label={`Ver ${titulo} no GitHub`} className={acao}><IconeApp id="painel" tam={20} /><span className={nome}>GitHub</span></button>}
                {NO_LINUX && !c && <button type="button" disabled={!!fazendo} onClick={() => tentar(baixar(l.completo))} title="Baixar para o computador" aria-label={`Baixar ${titulo} para o computador`} className={acao}><IconeAcao nome="baixar" /><span className={nome}>Baixar</span></button>}
                {c && c.origem && faltaEnviar(c) && <button type="button" disabled={!!fazendo} onClick={() => { aoErro(""); setEnvio(c); }} title="Enviar ao GitHub" aria-label={`Enviar ${titulo} ao GitHub`} className={acao}><IconeAcao nome="enviar" /><span className={nome}>Enviar</span></button>}
                {c && c.origem && !faltaEnviar(c) && <button type="button" disabled={!!fazendo} onClick={() => tentar(atualizar(c))} title="Trazer o que mudou no GitHub" aria-label={`Atualizar a cópia de ${titulo}`} className={acao}><IconeAcao nome="atualizar" /><span className={nome}>Atualizar</span></button>}
                {c && <button type="button" onClick={() => { abrirApp("terminal"); void mandarAoTerminal("", { titulo, projeto: c.pasta }); }} title="Terminal na pasta" aria-label={`Terminal em ${titulo}`} className={acao}><IconeApp id="terminal" tam={20} /><span className={nome}>Terminal</span></button>}
              </div>
            </li>
          );
        })}
      </ul>
      {envio && <Envio copia={envio} abrirApp={abrirApp} fechar={() => setEnvio(null)} />}
    </div>
  );
}

/** Última conferida antes de enviar: o que vai, para qual ramo e com que recado. */
function Envio({ copia, abrirApp, fechar }: { copia: Copia; abrirApp: (id: IdApp) => void; fechar: () => void }) {
  const [m, setM] = useState<Mudancas | null>(null);
  const [recado, setRecado] = useState("");
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const titulo = nomeBonito(copia.pasta);
  useEffect(() => { ponte.projetoMudancas(copia.pasta).then(setM).catch((e) => setErro(mensagem(e))); }, [copia.pasta]);
  useEffect(() => { const tecla = (e: KeyboardEvent) => { if (e.key === "Escape" && !indo) fechar(); }; window.addEventListener("keydown", tecla); return () => window.removeEventListener("keydown", tecla); }, [fechar, indo]);
  const soEnviar = !!m && m.arquivos.length === 0;
  const mandar = async () => {
    setIndo(true); setErro("");
    try { await enviar(copia, recado.trim() || "Envio pelo DeepNux", m!.ramo); void recarregar(true); fechar(); } catch (e) { setErro(mensagem(e)); void lerCopias(); }
    setIndo(false);
  };
  const botao = "min-h-11 rounded-xl px-4 text-sm";
  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center p-3" style={{ zIndex: 9500 }}>
      <button type="button" aria-label="Fechar sem enviar" onClick={() => !indo && fechar()} className="absolute inset-0 bg-black/60" />
      <div role="dialog" aria-label={`Enviar ${titulo} ao GitHub`} className="rolagem relative flex max-h-full w-full max-w-md flex-col gap-3 overflow-y-auto rounded-2xl bg-painel p-5">
        <h2 className="text-xl">Enviar {titulo} ao GitHub</h2>
        {!m && !erro && <p role="status" className="text-sm text-suave">Conferindo o que mudou…</p>}
        {m && <>
          <p className="text-sm">{soEnviar ? "As mudanças já estão gravadas e falta só enviar." : m.arquivos.length === 1 ? "Vai 1 arquivo." : `Vão ${m.arquivos.length} arquivos.`} O destino é o ramo <b className="mono">{m.ramo || "atual"}</b>.</p>
          {(m.ramo === "main" || m.ramo === "master") && <p className="text-sm text-aviso">Nos apps da suíte, enviar para o {m.ramo} pode gerar e publicar uma versão nova.</p>}
          {!soEnviar && <ul className="rolagem mono max-h-40 shrink-0 overflow-y-auto rounded-xl bg-fundo p-3 text-xs">{m.arquivos.slice(0, 200).map((a) => <li key={a} className={`break-all ${m.segredos.includes(a) ? "font-bold text-erro" : ""}`}>{a}</li>)}</ul>}
          {m.segredos.length > 0 && <p role="alert" className="text-sm text-erro">Em vermelho estão arquivos com cara de senha ou chave. Tire da pasta antes de enviar.</p>}
          {!soEnviar && <label className="text-sm text-suave">O que mudou<input value={recado} onChange={(e) => setRecado(e.target.value)} maxLength={200} placeholder="Ex.: textos da aba PDF" autoComplete="off" className="mt-1 min-h-11 w-full rounded-xl border border-borda bg-fundo px-3 text-texto outline-none focus:border-neon" /></label>}
        </>}
        {erro && <ErroDeProjeto erro={erro} abrirApp={abrirApp} antes={fechar} />}
        <div className="flex flex-wrap justify-end gap-2">
          {erro && <button type="button" onClick={() => { fechar(); abrirApp("terminal"); void mandarAoTerminal("", { titulo, projeto: copia.pasta }); }} className={`${botao} bg-painel2`}>Abrir no Terminal</button>}
          <button type="button" disabled={indo} onClick={fechar} className={`${botao} bg-painel2`}>Cancelar</button>
          <button type="button" disabled={!m || indo || m.segredos.length > 0 || (!soEnviar && !recado.trim())} onClick={() => void mandar()} className={`${botao} bg-neon font-bold text-fundo disabled:opacity-40`}>{indo ? "Enviando…" : "Enviar"}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Quando ainda não há lista: lendo, erro ou nada. */
export function SemProjetos() {
  const { erro, lendo } = useNuvem();
  if (erro) return <div className="space-y-2 py-3 text-sm"><p role="alert" className="text-suave">{erro}</p><button type="button" disabled={lendo} onClick={() => void recarregar()} className="min-h-10 rounded-lg bg-painel2 px-4">Tentar de novo</button></div>;
  return <p role="status" className="py-3 text-sm text-suave">Lendo os projetos do GitHub…</p>;
}

export function Projetos({ abrirApp }: { abrirApp: (id: IdApp) => void }) {
  const { projetos, lendo } = useNuvem();
  const { copias, erro: erroCopias } = useCopias();
  const [busca, setBusca] = useState("");
  const [so, setSo] = useState<"todos" | "pc">("todos");
  const [erro, setErro] = useState("");
  // outra janela (o Claude, o Terminal) pode ter mexido nos arquivos: confere ao abrir e ao voltar para cá
  useEffect(() => { void lerCopias(); const v = () => void lerCopias(); window.addEventListener("focus", v); return () => window.removeEventListener("focus", v); }, []);
  const linhas = useMemo(() => juntar(projetos ?? [], copias).filter((l) => (so === "pc" ? l.copia : l.completo && l.quando !== "" || l.copia) && `${nomeBonito(l.nome)} ${l.nome}`.toLowerCase().includes(busca.trim().toLowerCase())), [projetos, copias, so, busca]);
  const opcao = (id: "todos" | "pc", rotulo: string) => <button type="button" role="radio" aria-checked={so === id} onClick={() => setSo(id)} className={`min-h-11 rounded-xl px-4 text-sm ${so === id ? "bg-neon font-bold text-fundo" : "bg-painel2"}`}>{rotulo}</button>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl">Projetos</h1><p className="text-sm text-suave">{NO_LINUX ? "O projeto mora no GitHub. O DeepNux só baixa uma cópia quando você vai mexer nele." : "Os seus projetos no GitHub. Para trabalhar neles, use Importar projetos no Laboratório."}</p></div>
        <button type="button" disabled={lendo} onClick={() => { void recarregar(true); void lerCopias(); }} className="min-h-11 rounded-xl bg-painel2 px-4 text-sm disabled:opacity-50">{lendo ? "Lendo…" : "Ler de novo"}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar projeto" placeholder="Buscar projeto" autoComplete="off" className="min-h-11 min-w-0 flex-[1_1_200px] rounded-xl border border-borda bg-fundo px-4 text-sm outline-none focus:border-neon" />
        {NO_LINUX && <div role="radiogroup" aria-label="Mostrar" className="flex flex-wrap gap-2">{opcao("todos", "Todos do GitHub")}{opcao("pc", "No computador")}</div>}
      </div>
      {(erro || erroCopias) && <ErroDeProjeto erro={erro || erroCopias} abrirApp={abrirApp} />}
      {linhas.length > 0 ? <ListaDeProjetos linhas={linhas} abrirApp={abrirApp} aoErro={setErro} />
        : projetos === null && so === "todos" ? <SemProjetos /> : <p className="py-3 text-sm text-suave">{busca ? "Nenhum projeto com esse nome." : so === "pc" ? "Nenhuma cópia neste computador ainda." : "Nenhum projeto encontrado no GitHub."}</p>}
    </div>
  );
}
