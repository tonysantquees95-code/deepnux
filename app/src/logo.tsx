import desenho from "./marca/deepnux.svg";

/** Marca do DeepNux (Vetorial Tech): o "D" de aço com o núcleo ciano. Um desenho só, em vetor, para todos os tamanhos. */
export function Logo({ tam = 32 }: { tam?: number }) {
  return <img src={desenho} width={tam} height={tam} alt="DeepNux" draggable={false} className="shrink-0" />;
}

/** O banner: logo, nome e a frase da marca. É texto de verdade, então fica nítido e segue o tema. */
export function Marca() {
  return (
    <div className="flex items-center justify-center gap-4">
      <Logo tam={76} />
      <div className="min-w-0 text-left">
        <p className="titulo text-4xl leading-none">DEEP<span className="text-neon">NUX</span></p>
        <p className="mt-1.5 text-sm text-suave">A bancada do desenvolvedor no seu computador</p>
      </div>
    </div>
  );
}
