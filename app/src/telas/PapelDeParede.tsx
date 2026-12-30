// Papéis de parede em vetor: seguem a cor do tema (variáveis CSS), não pesam no download e ficam nítidos em qualquer tela.
import { memo, type ReactNode } from "react";
import type { Aparencia } from "../aparencia";

const TRACO = { fill: "var(--papel-traco)" };
const NEON = { fill: "var(--color-neon)" };
const d = (x: number, y: number, s: number) => `M${x} ${y}h${s * 0.6}l${s * 0.4} ${s * 0.36}v${s * 0.36}l${-s * 0.4} ${s * 0.36}h${-s * 0.6}z`;
const COLMEIA = Array.from({ length: 9 * 13 }, (_, i) => { const x = i % 13, y = Math.floor(i / 13); return { c: `M${x * 132 + (y % 2) * 66} ${y * 114 - 70}l60 35v70l-60 35-60-35v-70z`, o: 0.02 + (((x * 7 + y * 11) % 9) / 9) * 0.1 }; });

const DESENHOS: Record<Aparencia["papel"], ReactNode> = {
  nucleo: <><path d={d(820, -40, 900)} style={TRACO} opacity=".07" /><path d={d(910, 50, 720)} style={TRACO} opacity=".08" /><path d={d(1000, 140, 540)} style={TRACO} opacity=".1" /><path d="M1236 262l122 70v142l-122 70-122-70V332z" style={NEON} opacity=".55" /><path d="M1236 262l122 70-122 71-122-71z" fill="#fff" opacity=".28" /></>,
  camadas: <>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M0 ${330 + i * 95}L${420 + i * 60} ${240 + i * 100}L${900 - i * 30} ${400 + i * 80}L1600 ${190 + i * 118}V900H0z`} style={TRACO} opacity=".055" />)}</>,
  colmeia: <>{COLMEIA.map((h) => <path key={h.c} d={h.c} style={TRACO} opacity={h.o} />)}</>,
  horizonte: <><circle cx="1130" cy="560" r="230" style={NEON} opacity=".5" /><path d="M0 610L260 520 520 600 800 470 1090 600 1330 510 1600 590V900H0z" style={{ fill: "var(--ceu-2)" }} /><path d="M0 700L330 620 700 720 1050 630 1600 730V900H0z" style={TRACO} opacity=".09" /></>,
  liso: null,
};
export const NOMES_DOS_PAPEIS: [Aparencia["papel"], string][] = [["nucleo", "Núcleo"], ["camadas", "Camadas"], ["colmeia", "Colmeia"], ["horizonte", "Horizonte"], ["liso", "Liso"]];

export const PapelDeParede = memo(function PapelDeParede({ qual }: { qual: Aparencia["papel"] }) {
  return (
    <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to bottom left, var(--ceu-1), var(--ceu-2))" }}>
      <svg className="h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">{DESENHOS[qual]}</svg>
    </div>
  );
});
