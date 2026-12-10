// Caixa de entrada: lista o que o celular mandou. Nada baixa, abre ou executa sem um toque aqui.
import { SERVIDOR } from "../conta";
const ENDERECO_DE_ENVIO = `${SERVIDOR.replace("https://", "")}/enviar/`;
import { useCallback, useEffect, useRef, useState } from "react";
import { IconeApp } from "../icones";
import { ponte } from "../ponte";
import { apagar, baixar, listar, MUDOU, tamanho, type Caixa, type ItemEntrada } from "../entrada";

/** Textos maiores que isto são salvos como arquivo em vez de aparecer na janela. */
const TEXTO_NA_TELA = 64 * 1024;
const ehTexto = (i: ItemEntrada) => i.tipo !== "arquivo" && i.bytes <= TEXTO_NA_TELA;
const quando = (ms: number) => new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function Entrada() {
  const [caixa, setCaixa] = useState<Caixa | null>(null);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [recebidos, setRecebidos] = useState<{ item: ItemEntrada; salvo?: string }[]>([]);
  const [ocupado, setOcupado] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const lidos = useRef(new Set<string>());

  const ler = useCallback(async () => {
    try {
      const c = await listar();
      setCaixa(c); setErro("");
      // o texto é lido antes do toque: copiar precisa acontecer na hora do clique
      for (const i of c.itens.filter(ehTexto)) {
        if (lidos.current.has(i.id)) continue;
        lidos.current.add(i.id);
        void baixar(i, c.parte).then((b) => setTextos((t) => ({ ...t, [i.id]: new TextDecoder().decode(b) }))).catch(() => lidos.current.delete(i.id));
      }
    } catch (e) { setErro(mensagem(e)); }
  }, []);
  useEffect(() => {
    void ler();
    const t = window.setInterval(() => { if (document.visibilityState === "visible") void ler(); }, 30_000);
    return () => window.clearInterval(t);
  }, [ler]);

  /** Já está neste computador: sai da lista e é apagado do servidor. */
  const recebido = async (item: ItemEntrada, salvo?: string) => {
    setRecebidos((r) => [{ item, salvo }, ...r.filter((x) => x.item.id !== item.id)]);
    setCaixa((c) => c && { ...c, itens: c.itens.filter((i) => i.id !== item.id), usado: Math.max(0, c.usado - item.bytes) });
    await apagar(item.id).catch(() => setErro("Salvo aqui, mas não consegui apagar do servidor. Ele some sozinho em 7 dias."));
    window.dispatchEvent(new Event(MUDOU));
  };

  const abrirSalvo = async (nome: string) => {
    try {
      if (!(await ponte.entradaAbrir(nome))) setAviso("Por segurança, este tipo de arquivo não abre sozinho: mostrei a pasta.");
    } catch (e) { setErro(mensagem(e)); }
  };

  const receber = async (item: ItemEntrada) => {
    setOcupado(item.id); setErro(""); setAviso("");
    try {
      const salvo = await ponte.entradaSalvar(item.tipo === "arquivo" ? item.nome : `${item.nome}.txt`, await baixar(item, caixa!.parte));
      await recebido(item, salvo);
      await abrirSalvo(salvo);
    } catch (e) { setErro(mensagem(e)); }
    setOcupado("");
  };

  const copiar = async (item: ItemEntrada) => {
    setErro(""); setAviso("");
    try { await navigator.clipboard.writeText(textos[item.id]!); }
    catch { setErro("Não consegui copiar sozinho. Selecione o texto e use Ctrl+C."); return; }
    setAviso("Texto copiado.");
    if (caixa?.itens.some((i) => i.id === item.id)) await recebido(item);
  };

  const remover = async (item: ItemEntrada) => {
    if (confirmar !== item.id) { setConfirmar(item.id); return; }
    setConfirmar("");
    try { await apagar(item.id); await ler(); window.dispatchEvent(new Event(MUDOU)); } catch (e) { setErro(mensagem(e)); }
  };

  const principal = "min-h-10 rounded-xl bg-neon px-4 text-sm font-bold text-fundo disabled:opacity-50";
  const secundario = "min-h-10 rounded-xl border border-borda px-3 text-sm text-texto";
  const cartao = (item: ItemEntrada, salvo: string | undefined, novo: boolean) => (
    <li key={item.id} className="space-y-2 rounded-2xl border border-borda bg-fundo p-3">
      <div className="min-w-0">
        <b className="block break-all text-sm">{item.nome}</b>
        <span className="text-xs text-suave">{item.tipo === "link" ? "Link" : item.tipo === "texto" ? "Texto" : "Arquivo"} · {tamanho(item.bytes)} · {quando(item.criado)}{salvo ? " · em Downloads/DeepNux" : ""}</span>
      </div>
      {ehTexto(item) && <p className="rolagem max-h-28 select-text overflow-y-auto whitespace-pre-wrap break-all rounded-xl border border-borda bg-painel p-2 text-sm">{textos[item.id] ?? "Lendo…"}</p>}
      <div className="flex flex-wrap gap-2">
        {ehTexto(item)
          ? <button className={principal} disabled={textos[item.id] === undefined} onClick={() => void copiar(item)}>Copiar texto</button>
          : salvo
            ? <button className={principal} onClick={() => void abrirSalvo(salvo)}>Abrir</button>
            : <button className={principal} disabled={!!ocupado} onClick={() => void receber(item)}>{ocupado === item.id ? "Baixando…" : "Abrir"}</button>}
        {novo && <button className={`${secundario} ${confirmar === item.id ? "border-erro font-bold text-erro" : ""}`} disabled={ocupado === item.id} onClick={() => void remover(item)} onBlur={() => setConfirmar("")}>{confirmar === item.id ? "Apagar de vez?" : "Apagar"}</button>}
      </div>
    </li>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold"><span className="text-neon"><IconeApp id="entrada" tam={26} /></span>Caixa de entrada</h1>
        <p className="text-sm text-suave">Mandou no celular, chegou no DeepNux. No celular, abra <b className="mono text-texto">{ENDERECO_DE_ENVIO}</b> e envie o texto, o link ou o arquivo.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className={secundario} onClick={() => void ler()}>Atualizar lista</button>
        <button className={secundario} onClick={() => void ponte.entradaAbrir("").catch((e) => setErro(mensagem(e)))}>Abrir a pasta</button>
        {caixa && <span className="text-xs text-suave">{tamanho(caixa.usado)} de {tamanho(caixa.cota)}</span>}
      </div>
      {erro && <p role="alert" className="rounded-lg border border-erro/40 p-2 text-sm text-erro">{erro}</p>}
      {aviso && <p role="status" className="text-sm text-ok">{aviso}</p>}
      {!caixa && !erro && <p role="status" className="text-sm text-suave">Olhando a caixa…</p>}
      {caixa && !caixa.itens.length && !recebidos.length && (
        <p className="rounded-2xl border border-dashed border-borda p-5 text-sm">Nada por aqui. O que você mandar do celular aparece nesta janela.</p>
      )}
      {caixa && !!caixa.itens.length && <section aria-label="Chegaram"><ul className="space-y-2">{caixa.itens.map((i) => cartao(i, undefined, true))}</ul></section>}
      {!!recebidos.length && (
        <section aria-label="Já recebidos" className="space-y-2"><h2 className="text-sm font-bold">Já recebidos</h2><ul className="space-y-2">{recebidos.map((r) => cartao(r.item, r.salvo, false))}</ul></section>
      )}
      <p className="text-xs text-suave">Até 25 MB por arquivo e 100 MB na fila. O item sai do servidor quando chega aqui, ou sozinho em 7 dias.</p>
    </div>
  );
}
