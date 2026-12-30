import { useMemo, useState } from "react";
import { BUILD, haNovaVersao, procurarVersao, procurarVersaoNoLinux, type InfoVersao } from "../atualizacao";
import { ATUALIZAR_NO_LINUX } from "../ilha";
import { mandarAoTerminal } from "../pixoBus";
import type { IdApp } from "../janelas";
import { ponte } from "../ponte";
import { NO_LINUX } from "../sistema";
import { guardarToken, lerToken } from "../token";
import type { Sessao } from "../conta";
import { FeedbackDoApp } from "./FeedbackDoApp";
import { Novidades } from "./Novidades";
import { Termos, Tour } from "./Apresentacao";
import { NOVIDADES } from "../novidades";
import { AvisoAtualizacao, type MotorDeAtualizacao } from "../vetorial-kit/react.tsx";

type Janela = null | "tour" | "termos" | "novidades" | "feedback";

/** Ajustes › Sobre o DeepNux. */
export function Ajustes({ abrirApp, sessao, aoSair }: { abrirApp: (id: IdApp) => void; sessao: Sessao; aoSair: () => void }) {
  const [janela, setJanela] = useState<Janela>(null);
  const [msg, setMsg] = useState("");
  const [semToken, setSemToken] = useState(() => !lerToken());
  const [nova, setNova] = useState<InfoVersao | null>(null);
  const [novaNoLinux, setNovaNoLinux] = useState(0);
  const procurarNoLinux = async () => {
    setMsg("Procurando…"); setNovaNoLinux(0);
    try {
      const n = await procurarVersaoNoLinux();
      if (!n) { setMsg("Não consegui verificar agora."); return; }
      if (haNovaVersao(BUILD, n)) { setNovaNoLinux(n); setMsg(`Versão 1.${n} disponível.`); } else setMsg(BUILD ? "Você já está na versão mais nova." : `A versão publicada é a 1.${n}.`);
    } catch { setMsg("Sem conexão para verificar."); }
  };
  const atualizarNoLinux = async () => {
    try { abrirApp("terminal"); await mandarAoTerminal(ATUALIZAR_NO_LINUX, { titulo: "Atualizar o DeepNux" }); } catch (e) { setMsg(String(e)); }
  };
  const procurar = async () => {
    setMsg("Procurando…");
    try {
      const v = await procurarVersao();
      if (!v) { setMsg("Não consegui verificar agora."); return; }
      if (haNovaVersao(BUILD, v.numero)) { setNova(v); setMsg(`Versão 1.${v.numero} disponível.`); } else { setNova(null); setMsg("Você já está na versão mais nova."); }
    } catch { setMsg("Sem conexão para verificar."); }
  };
  // download e instalação no padrão da suíte (vetorial-kit): barra do download e a pessoa toca em Instalar agora
  const motor = useMemo<MotorDeAtualizacao>(() => ({
    podeAtualizar: true,
    baixar: (url, sha256, tamanho) => ponte.atualizarBaixar(url, tamanho, sha256),
    progresso: async () => {
      const p = await ponte.atualizarProgresso();
      return { estado: p.erro ? "erro" : p.pronto ? "pronta" : "baixando", feitos: p.baixado, total: p.total, erro: p.erro ?? undefined };
    },
    instalar: () => ponte.atualizarInstalar(),
    avisoInstalar: "O instalador do DeepNux abre; siga os passos dele.",
  }), [ponte]);
  const linha = "flex min-h-12 w-full items-center justify-between rounded-xl border border-borda bg-painel px-4 py-3 text-left";
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Ajustes</h1><p className="text-sm text-suave">Sobre o DeepNux{BUILD > 0 ? ` · versão 1.${BUILD}` : ""}</p></div>
      <div className="space-y-2">
        <button className={linha} onClick={() => setJanela("tour")}>Como o DeepNux funciona<span aria-hidden>›</span></button>
        <button className={linha} onClick={() => setJanela("termos")}>Termos de uso<span aria-hidden>›</span></button>
        <button className={linha} onClick={() => setJanela("novidades")}>O que há de novo<span aria-hidden>›</span></button>
        <button className={linha} onClick={() => setJanela("feedback")}>Enviar feedback ou reportar um erro<span aria-hidden>›</span></button>
      </div>
      {NO_LINUX ? (
        <section className="space-y-2 rounded-2xl border border-borda bg-painel p-4" aria-label="Atualização">
          <h2 className="font-bold">Atualização</h2>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => void procurarNoLinux()} className="min-h-11 rounded-xl border border-borda px-4 text-sm">Procurar atualizações</button>
            {novaNoLinux > 0 && <button onClick={() => void atualizarNoLinux()} className="min-h-11 rounded-xl bg-neon px-4 text-sm font-bold text-fundo">Atualizar pelo terminal</button>}
            {msg && <span role="status" className="text-sm text-suave">{msg}</span>}
          </div>
          <p className="text-xs text-suave">A instalação pede a sua senha no terminal. Ao terminar, feche e abra o DeepNux.</p>
        </section>
      ) : (
      <section className="space-y-2 rounded-2xl border border-borda bg-painel p-4" aria-label="Atualização">
        <h2 className="font-bold">Atualização</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => void procurar()} className="min-h-11 rounded-xl border border-borda px-4 text-sm">Procurar atualizações</button>
          {msg && <span role="status" className="text-sm text-suave">{msg}</span>}
        </div>
        {nova && <AvisoAtualizacao key={nova.numero} app="DeepNux" nova={nova} motor={motor} />}
      </section>
      )}
      <section className="space-y-2 rounded-2xl border border-borda bg-painel p-4" aria-label="Conta">
        <h2 className="font-bold">Conta</h2>
        <p className="text-sm text-suave">Vetorial ID: <b className="text-texto">{sessao.email}</b>{sessao.admin ? " · administrador" : ""}</p>
        <button onClick={aoSair} className="min-h-11 rounded-xl border border-borda px-4 text-sm">Sair do Vetorial ID</button>
      </section>
      <section className="space-y-2 rounded-2xl border border-borda bg-painel p-4" aria-label="Privacidade">
        <h2 className="font-bold">Privacidade</h2>
        <p className="text-sm text-suave">Os projetos e os builds vêm do servidor do Painel Dev, com o seu Vetorial ID. Se você colou um token do GitHub em Builds e testes, ele fica só neste computador e é apagado quando você sai da conta.</p>
        <button disabled={semToken} onClick={() => { guardarToken(""); setSemToken(true); }} className="min-h-11 rounded-xl border border-erro/60 px-4 text-sm text-erro disabled:opacity-50">{semToken ? "Nenhum token guardado aqui" : "Apagar o token do GitHub"}</button>
      </section>
      {janela === "tour" && <div className="fixed inset-0 z-50 bg-fundo p-5"><div className="mx-auto flex h-full max-w-lg flex-col"><Tour aoTerminar={() => setJanela(null)} aoFechar={() => setJanela(null)} rotuloFinal="Fechar" /></div></div>}
      {janela === "termos" && <Termos aoFechar={() => setJanela(null)} />}
      {janela === "novidades" && <Novidades itens={[...NOVIDADES].reverse()} aoFechar={() => setJanela(null)} />}
      {janela === "feedback" && <FeedbackDoApp aoFechar={() => setJanela(null)} />}
    </div>
  );
}
