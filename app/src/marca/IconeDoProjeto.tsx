import { arquivoDoIcone, nomeBonito } from "../suite";
import deepnux from "./deepnux.svg";

const ARQUIVOS = import.meta.glob<string>("./apps/*.webp", { eager: true, query: "?url", import: "default" });

/** Ícone de um projeto da suíte; sem desenho próprio, a primeira letra do nome. */
export function IconeDoProjeto({ repo, tam = 36 }: { repo: string; tam?: number }) {
  const nome = arquivoDoIcone(repo);
  const src = nome === "deepnux" ? deepnux : ARQUIVOS[`./apps/${nome}.webp`];
  if (src) return <img src={src} width={tam} height={tam} alt="" draggable={false} className="shrink-0 rounded-[22%]" />;
  return <span aria-hidden style={{ width: tam, height: tam }} className="titulo grid shrink-0 place-items-center rounded-[22%] bg-painel2 text-suave">{nomeBonito(repo)[0]}</span>;
}
