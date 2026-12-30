// Estúdio: temas, cenas, barra de baixo, Pixo, papel de parede, cantos e desempenho.
import type { ReactNode } from "react";
import { alternarFav, CENAS, PADRAO, TEMAS, type Aparencia, type Tema } from "../aparencia";
import { irParaAba, mudar, useAba, useAparencia, type AbaDoEstudio } from "../estiloAtual";
import { IconeApp } from "../icones";
import type { IdApp } from "../janelas";
import { NOMES_DOS_PAPEIS, PapelDeParede } from "./PapelDeParede";

const ABAS: [AbaDoEstudio, string][] = [["temas", "Temas"], ["cenas", "Cenas"], ["barra", "Barra de baixo"], ["pixo", "Ilha e Pixo"], ["papel", "Papel de parede"], ["cantos", "Cantos"], ["desempenho", "Desempenho"]];
const marcado = (sim: boolean) => `flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 text-sm ${sim ? "border-neon bg-neon font-bold text-fundo" : "border-borda text-texto"}`;

function Opcoes<T extends string | boolean>({ titulo, valor, opcoes, escolher }: { titulo: string; valor: T; opcoes: [T, string, ReactNode?][]; escolher: (v: T) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-bold">{titulo}</legend>
      <div role="radiogroup" aria-label={titulo} className="flex flex-wrap gap-3">
        {opcoes.map(([v, rotulo, antes]) => <button key={String(v)} type="button" role="radio" aria-checked={valor === v} onClick={() => escolher(v)} className={marcado(valor === v)}>{antes}{rotulo}</button>)}
      </div>
    </fieldset>
  );
}

export function Estudio({ apps }: { apps: readonly { id: IdApp; rotulo: string }[] }) {
  const a = useAparencia();
  const aba = useAba();
  const set = <K extends keyof Aparencia>(k: K) => (v: Aparencia[K]) => mudar((x) => ({ ...x, [k]: v }));
  const cena = CENAS.find((c) => c.id === a.cena)!.rotulo;
  const escolherCena = <Opcoes titulo="Cena em uso" valor={a.cena} opcoes={CENAS.map((c) => [c.id, c.rotulo])} escolher={set("cena")} />;
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Estúdio</h1><p className="text-sm text-suave">Deixe o DeepNux do seu jeito. Vale na hora e fica guardado neste computador.</p></div>
      <div role="tablist" aria-label="Partes do Estúdio" className="flex flex-wrap gap-2">
        {ABAS.map(([id, rotulo]) => <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => irParaAba(id)}
          className={`min-h-10 rounded-full border px-4 text-sm ${aba === id ? "border-neon bg-neon/15 font-bold text-texto" : "border-borda text-suave"}`}>{rotulo}</button>)}
      </div>
      <div role="tabpanel" className="space-y-5 rounded-2xl border border-borda bg-fundo p-4">
        {aba === "temas" && <>
          <Opcoes titulo="Claro ou escuro" valor={a.modo} opcoes={[["escuro", "Escuro"], ["claro", "Claro"]]} escolher={set("modo")} />
          <Opcoes titulo={`Cores da cena ${cena}`} valor={a.temas[a.cena]} escolher={(t: Tema) => mudar((x) => ({ ...x, temas: { ...x.temas, [x.cena]: t } }))}
            opcoes={(Object.keys(TEMAS) as Tema[]).map((t) => [t, TEMAS[t].rotulo, <span key="cor" aria-hidden className="h-4 w-4 rounded-full border border-borda" style={{ background: `linear-gradient(135deg, ${TEMAS[t].neon}, ${TEMAS[t].magenta})` }} />])} />
        </>}
        {aba === "cenas" && <>
          {escolherCena}
          <p className="text-sm text-suave">Cada cena tem as suas cores e os seus apps na barra e na mesa. “Tudo” mostra todos os apps; “Foco” deixa na mesa só a conversa e os projetos, com o Pixo pequeno, sem o aviso escrito.</p>
          <button type="button" onClick={() => mudar((x) => ({ ...x, temas: PADRAO.temas, favs: PADRAO.favs }))} className="min-h-11 rounded-xl border border-borda px-4 text-sm">Restaurar as cenas de fábrica</button>
        </>}
        {aba === "barra" && <>
          {escolherCena}
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold">Apps na barra da cena {cena}</legend>
            <div className="flex flex-wrap gap-3">
              {apps.filter((p) => PADRAO.favs.tudo.includes(p.id)).map((p) => { const sim = a.favs[a.cena].includes(p.id); return <button key={p.id} type="button" role="checkbox" aria-checked={sim} onClick={() => mudar((x) => alternarFav(x, p.id))} className={marcado(sim)}><IconeApp id={p.id} tam={20} />{p.rotulo}</button>; })}
            </div>
            <p className="text-xs text-suave">Um app aberto aparece na barra mesmo desmarcado.</p>
          </fieldset>
          <Opcoes titulo="Tamanho dos ícones" valor={a.icones} opcoes={[["pequenos", "Pequenos"], ["medios", "Médios"], ["grandes", "Grandes"]]} escolher={set("icones")} />
          <Opcoes titulo="Nomes embaixo dos ícones" valor={a.nomes} opcoes={[[false, "Sem nomes"], [true, "Com nomes"]]} escolher={set("nomes")} />
          <Opcoes titulo="Fundo da barra" valor={a.barra} opcoes={[["vidro", "Vidro"], ["solida", "Sólida"]]} escolher={set("barra")} />
        </>}
        {aba === "pixo" && <>
          <Opcoes titulo="Tamanho da ilha" valor={a.pixo} opcoes={[["completo", "Com aviso escrito"], ["compacto", "Só o Pixo"]]} escolher={set("pixo")} />
          <Opcoes titulo="Movimento do Pixo" valor={a.pixoAnimado} opcoes={[[true, "Animado"], [false, "Parado"]]} escolher={set("pixoAnimado")} />
        </>}
        {aba === "papel" && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold">Papel de parede</legend>
            <div role="radiogroup" aria-label="Papel de parede" className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 132px), 1fr))" }}>
              {NOMES_DOS_PAPEIS.map(([id, nome]) => (
                <button key={id} type="button" role="radio" aria-label={nome} aria-checked={a.papel === id} onClick={() => set("papel")(id)} className={`rounded-xl border-2 p-1.5 text-sm ${a.papel === id ? "border-neon font-bold" : "border-borda"}`}>
                  <span className="relative mb-1.5 block h-[72px] overflow-hidden rounded-lg"><PapelDeParede qual={id} /></span>
                  <span className="flex justify-between px-1">{nome}{a.papel === id && <span className="text-xs font-normal text-suave">em uso</span>}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {aba === "cantos" && <Opcoes titulo="Cantos das janelas e caixas" valor={a.cantos} opcoes={[["retos", "Retos"], ["padrao", "Padrão"], ["redondos", "Redondos"]]} escolher={set("cantos")} />}
        {aba === "desempenho" && <>
          <Opcoes titulo="Modo leve" valor={a.leve} opcoes={[[false, "Desligado"], [true, "Ligado"]]} escolher={set("leve")} />
          <p className="text-sm text-suave">O modo leve desliga o desfoque e as animações da tela, para pesar menos em computador fraco.</p>
        </>}
      </div>
    </div>
  );
}
