import type { CSSProperties, ReactNode } from "react";
import type { IdApp } from "./janelas";

// Ícones do DeepNux: traço fino arredondado (1.8), sem preenchimento, cor = currentColor.
const D: Record<IdApp, ReactNode> = {
  inicio: <path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6H9v6H6a2 2 0 0 1-2-2z" />,
  laboratorio: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" /><path d="M7.5 15h9" /></>,
  terminal: <><rect x="3" y="4.5" width="18" height="15" rx="2.4" /><path d="M7 10l3 2.5L7 15M12.5 15h4.5" /></>,
  android: <><rect x="7" y="2.5" width="10" height="19" rx="2.4" /><path d="M11 18.5h2" /></>,
  painel: <><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="9" r="2" /><path d="M6 7v10M18 11c0 4-6 4-12 6" /></>,
  arquivos: <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  vindex: <><path d="M5 4h9l5 5v11H5z" /><path d="M14 4v5h5M8.5 14l1.8 3 3.2-6" /></>,
  velox: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  documentos: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  estudio: <><path d="M12 3a9 9 0 1 0 0 18c1.3 0 1.9-.8 1.9-1.7 0-1.4-1.4-1.6-1.4-2.8 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" /><path d="M7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01" /></>,
  claude: <><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H6a2 2 0 0 1-2-2z" /><path d="M12 7.500v6M9 10.500h6" /></>,
  entrada: <><path d="M4 13l2.5-8h11L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><path d="M4 13h4.500l1.500 2.500h4l1.500-2.500H20" /></>,
  projetos: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M10 11.500l-2.500 2.250 2.500 2.250M14 11.500l2.500 2.250-2.500 2.250" /></>,
  muse: <><path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /><path d="M14.500 4H20v5.500M20 4l-8.500 8.500" /></>,
  meusapps: <><rect x="4" y="4" width="6.500" height="6.500" rx="1.600" /><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.600" /><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.600" /><path d="M16.750 13.500v6M14 17l2.750 2.750L19.500 17" /></>,
  // engrenagem de verdade: 8 dentes e furo no meio (nunca parecida com um sol)
  ajustes: <><path d="M18.76 10.20L21.56 10.36L21.56 13.64L18.76 13.80L18.06 15.51L19.92 17.60L17.60 19.92L15.51 18.06L13.80 18.76L13.64 21.56L10.36 21.56L10.20 18.76L8.49 18.06L6.40 19.92L4.08 17.60L5.94 15.51L5.24 13.80L2.44 13.64L2.44 10.36L5.24 10.20L5.94 8.49L4.08 6.40L6.40 4.08L8.49 5.94L10.20 5.24L10.36 2.44L13.64 2.44L13.80 5.24L15.51 5.94L17.60 4.08L19.92 6.40L18.06 8.49z" /><circle cx="12" cy="12" r="2.900" /></>,
};

/** Uma cor por app: o olho acha pela cor antes de ler o nome. */
export const COR_DO_APP: Record<IdApp, string> = {
  inicio: "#29d8ff", projetos: "#5fb0ff", claude: "#ff9d73", muse: "#ff8fc7", terminal: "#6fe3a6", meusapps: "#8fa2ff", android: "#b6de62", painel: "#c39bff", entrada: "#ffc95c",
  documentos: "#ff8585", estudio: "#4fe0d2", ajustes: "#b4c3d4", laboratorio: "#6fe3a6", arquivos: "#ffc95c", vindex: "#8fa2ff", velox: "#ff9166",
};
/** O ícone do app dentro do "D" da marca. */
export function Ladrilho({ id, tam = 46 }: { id: IdApp; tam?: number }) {
  return <span aria-hidden className="ladrilho forma-d grid shrink-0 place-items-center" style={{ "--c": COR_DO_APP[id], width: tam, height: tam } as CSSProperties}><IconeApp id={id} tam={Math.round(tam * 0.52)} /></span>;
}
const ACOES = {
  baixar: <path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M4.500 19.500h15" />,
  enviar: <path d="M12 15.500v-11M7.500 9L12 4.500 16.500 9M4.500 19.500h15" />,
  atualizar: <path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 4v4h-4" />,
  fechar: <path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  mais: <path d="M12 5v14M5 12h14" />,
};
export function IconeAcao({ nome, tam = 20 }: { nome: keyof typeof ACOES; tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ACOES[nome]}</svg>;
}

/** Grade de 9 pontos: botão "Aplicativos" da barra lateral. */
export function IconeGrade({ tam = 24 }: { tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{[5, 12, 19].flatMap((x) => [5, 12, 19].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" />))}</svg>;
}
/** Tela cheia / sair da tela cheia. */
export function IconeBusca({ tam = 24 }: { tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>;
}
/** Tela cheia / sair da tela cheia. */
export function IconeMenu({ tam = 24 }: { tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
}
/** Tela cheia / sair da tela cheia. */
export function IconeTelaCheia({ cheia, tam = 18 }: { cheia: boolean; tam?: number }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{cheia ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg>;
}

export function IconeApp({ id, tam = 24 }: { id: IdApp; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{D[id]}</svg>
  );
}

/** Ícones das telas de apresentação, no mesmo traço fino do DeepNux. */
const EXTRAS = {
  caixa: <><path d="M4 8.500 12 4l8 4.500v7L12 20l-8-4.500z" /><path d="M4 8.500 12 13l8-4.500M12 13v7" /></>,
  foguete: <><path d="M12 3c3.500 2.500 5 6 4 11H8c-1-5 .5-8.500 4-11z" /><path d="M8 11l-3 3v3l3.500-1.500M16 11l3 3v3l-3.500-1.500M10.500 17.500 12 21l1.500-3.500" /></>,
};
export type NomeTour = IdApp | keyof typeof EXTRAS;
export function IconeTour({ nome, tam = 24, className }: { nome: NomeTour; tam?: number; className?: string }) {
  return <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{nome === "caixa" || nome === "foguete" ? EXTRAS[nome] : D[nome]}</svg>;
}
