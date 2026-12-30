// A mesa do DeepNux: continuar de onde parou, os projetos do GitHub, os builds e o que chegou do celular.
import { useEffect, useState, type ReactNode } from "react";
import type { Conversa } from "../claude";
import { nomeDoProjeto } from "../claude";
import { pedirAoClaude } from "../claudeBus";
import type { Cena } from "../aparencia";
import { useCopias } from "../copias";
import { baixar, type ItemEntrada } from "../entrada";
import { juntar, type EstadoDoBuild } from "../forge";
import { tempoRelativo } from "../github";
import { IconeApp } from "../icones";
import type { IdApp } from "../janelas";
import { laboratorios, type EstadoWsl } from "../laboratorio";
import { useNuvem } from "../nuvem";
import { ponte } from "../ponte";
import { NO_LINUX } from "../sistema";
import { nomeBonito } from "../suite";
import { PixoAnimado } from "./PixoAnimado";
import { ListaDeProjetos, SemProjetos } from "./Projetos";

const saudacao = (h: number): string => (h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");
const primeiroNome = (u: string): string => (u.includes("@") ? "" : u.trim().split(/\s+/)[0] ?? "");
const ultimaConversa = (): Conversa | null => { try { const l = JSON.parse(localStorage.getItem("vynx.claude.conversas") ?? "[]") as Conversa[]; return Array.isArray(l) && l[0]?.id ? l[0] : null; } catch { return null; } };
/** O fim da última fala do Claude, sem marcas de formatação. */
const resumoDe = (c: Conversa): string => { const t = [...c.falas].reverse().find((f) => f.de === "claude"); const s = (t?.traducao || t?.texto || "").replace(/[*`#_>]/g, "").replace(/\s+/g, " ").trim(); return s.length > 150 ? `${s.slice(0, 147)}…` : s; };

const BUILD: Record<EstadoDoBuild, [string, string]> = { ok: ["Pronto", "text-ok"], falhou: ["Falhou", "text-erro"], rodando: ["Gerando", "text-aviso"], cancelado: ["Cancelado", "text-suave"] };

function Destaque({ titulo, sobre, texto, animado, children }: { titulo: string; sobre: string; texto: string; animado: boolean; children: ReactNode }) {
  return (
    <section aria-label="Continuar" className="destaque flex items-center gap-5 rounded-xl bg-neon py-5 pl-5 pr-10 text-fundo @2xl:pl-6 @2xl:pr-16">
      <span className="hidden @2xl:block"><PixoAnimado humor="ok" tam={92} animado={animado} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm">{sobre}</p>
        <h2 className="mt-0.5 break-words text-xl leading-tight @2xl:text-2xl">{titulo}</h2>
        {texto && <p className="mt-1.5 max-w-[60ch] break-words text-sm">{texto}</p>}
        <div className="mt-4 flex flex-wrap gap-2">{children}</div>
      </div>
    </section>
  );
}
function Cartao({ titulo, acao, aoTocar, children }: { titulo: string; acao: string; aoTocar: () => void; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="rounded-xl bg-painel px-4 py-3.5">
      <div className="mb-1 flex items-center justify-between gap-3"><h2 className="text-base">{titulo}</h2><button type="button" onClick={aoTocar} className="min-h-9 shrink-0 text-sm text-neon">{acao}</button></div>
      {children}
    </section>
  );
}

export function Inicio({ ir, usuario, cena, animado }: { ir: (id: IdApp) => void; usuario: string; cena: Cena; animado: boolean }) {
  const { projetos, builds, chegou, parte, erro: erroNuvem } = useNuvem();
  const { copias } = useCopias();
  const [erro, setErro] = useState("");
  const [wsl, setWsl] = useState<EstadoWsl | null>(null);
  useEffect(() => { if (!NO_LINUX) ponte.estadoWsl().then(setWsl).catch(() => setWsl({ instalado: false, virtualizacao: null, distros: [] })); }, []);
  const labs = wsl ? laboratorios(wsl.distros).length : 0;
  const conversa = NO_LINUX ? ultimaConversa() : null;
  const nome = primeiroNome(usuario);
  const forte = "min-h-10 rounded-lg bg-fundo px-4 text-sm font-bold text-texto", fraco = "min-h-10 rounded-lg bg-fundo/15 px-4 text-sm font-bold";
  const foco = cena === "foco";

  /** O texto ou o arquivo vira um pedido pronto na conversa; quem envia é a pessoa. */
  const mandarAoClaude = async (i: ItemEntrada) => {
    setErro("");
    try {
      const b = await baixar(i, parte);
      const texto = i.tipo === "arquivo" ? `Veja o arquivo ~/Downloads/DeepNux/${await ponte.entradaSalvar(i.nome, b)}: ` : new TextDecoder().decode(b).slice(0, 7000);
      pedirAoClaude({ texto }); ir("claude");
    } catch (e) { setErro(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <div className="@container mx-auto w-full max-w-[1500px] space-y-4">
      <h1 className="text-2xl @2xl:text-[26px]">{saudacao(new Date().getHours())}{nome ? `, ${nome}` : ""}</h1>
      <div className={`grid items-start gap-4 ${foco ? "" : "@4xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]"}`}>
        <div className="grid min-w-0 gap-4">
          {!NO_LINUX ? (
            <Destaque animado={animado} sobre="Laboratório" titulo={!wsl ? "Procurando o WSL…" : !wsl.instalado ? "Ligue o WSL2 para criar laboratórios" : labs ? `${labs} ${labs === 1 ? "laboratório pronto" : "laboratórios prontos"}` : "Crie o primeiro laboratório"} texto="Um Linux isolado para testar sem mexer nos seus arquivos.">
              <button type="button" onClick={() => ir("laboratorio")} className={forte}>Abrir o Laboratório</button><button type="button" onClick={() => ir("terminal")} className={fraco}>Terminal</button>
            </Destaque>
          ) : conversa ? (
            <Destaque animado={animado} sobre={conversa.projeto ? `Continuar com o Claude, no ${nomeBonito(conversa.projeto)}` : "Continuar com o Claude"} titulo={conversa.titulo} texto={resumoDe(conversa)}>
              <button type="button" onClick={() => { pedirAoClaude({ conversa: conversa.id }); ir("claude"); }} className={forte}>Abrir conversa</button><button type="button" onClick={() => { pedirAoClaude({ projeto: conversa.projeto }); ir("claude"); }} className={fraco} title={nomeDoProjeto(conversa.projeto)}>Nova conversa</button>
            </Destaque>
          ) : (
            <Destaque animado={animado} sobre="Claude ao vivo" titulo="O que vamos construir hoje?" texto="Peça em português, veja os Pixos trabalhando e teste a prévia antes de aprovar.">
              <button type="button" onClick={() => ir("claude")} className={forte}>Falar com o Claude</button><button type="button" onClick={() => ir("projetos")} className={fraco}>Escolher um projeto</button>
            </Destaque>
          )}
          {erro && <p role="alert" className="rounded-xl bg-painel p-3 text-sm text-erro">{erro}</p>}
          <Cartao titulo="Seus projetos no GitHub" acao="Ver todos" aoTocar={() => ir("projetos")}>
            {projetos === null ? <SemProjetos /> : projetos.length ? <ListaDeProjetos linhas={juntar(projetos, copias).slice(0, 4)} abrirApp={ir} aoErro={setErro} /> : <p className="py-3 text-sm text-suave">Nenhum projeto encontrado no GitHub.</p>}
          </Cartao>
        </div>
        {!foco && (
          <div className="grid min-w-0 gap-4">
            <Cartao titulo="Builds" acao="Abrir Painel Dev" aoTocar={() => ir("painel")}>
              {builds === null ? <p className="py-3 text-sm text-suave">{erroNuvem ? "Sem notícias dos builds agora." : "Lendo os builds…"}</p> : !builds.length ? <p className="py-3 text-sm text-suave">Nenhum build recente.</p> : (
                <ul className="divide-y divide-borda">{builds.slice(0, 5).map((b) => { const [t, cor] = BUILD[b.estado]; return (
                  <li key={b.repo}><button type="button" disabled={!b.link} onClick={() => void ponte.abrirLink(b.link)} title="Ver no GitHub" className="flex w-full items-center justify-between gap-3 py-2.5 text-left">
                    <span className="min-w-0"><b className="block truncate text-sm">{nomeBonito(b.repo)}</b><span className="block truncate text-xs text-suave">{[tempoRelativo(b.quando), b.texto].filter(Boolean).join(" · ")}</span></span>
                    <span className={`flex shrink-0 items-center gap-1.5 text-xs font-semibold ${cor}`}><span aria-hidden className="h-2 w-2 rounded-full bg-current" />{t}</span>
                  </button></li>); })}</ul>
              )}
            </Cartao>
            {NO_LINUX && (
              <Cartao titulo="Chegou do celular" acao="Ver tudo" aoTocar={() => ir("entrada")}>
                {!chegou.length ? <p className="py-3 text-sm text-suave">Nada novo. O que você mandar do celular aparece aqui.</p> : (
                  <ul className="divide-y divide-borda">{chegou.slice(0, 3).map((i) => (
                    <li key={i.id} className="flex flex-wrap items-center gap-3 py-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-painel2 text-suave"><IconeApp id={i.tipo === "arquivo" ? "documentos" : "entrada"} tam={20} /></span>
                      <span className="min-w-0 flex-1"><b className="block truncate text-sm">{i.nome}</b><span className="block truncate text-xs text-suave">{tempoRelativo(new Date(i.criado).toISOString())}</span></span>
                      <button type="button" onClick={() => void mandarAoClaude(i)} aria-label={`Mandar ${i.nome} ao Claude`} className="min-h-10 rounded-lg bg-painel2 px-3 text-xs font-semibold">Mandar ao Claude</button>
                    </li>
                  ))}</ul>
                )}
              </Cartao>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
