import icone from "./marca/icone.png";

/** Marca do DeepNux (Vetorial Tech): o "D" metálico com o núcleo ciano. */
export function Logo({ tam = 32 }: { tam?: number }) {
  return <img src={icone} width={tam} height={tam} alt="DeepNux" draggable={false} className="shrink-0" />;
}
