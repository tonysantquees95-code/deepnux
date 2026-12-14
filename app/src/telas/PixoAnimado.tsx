// Pixo em vetor: o robô da ilha com animação suave em vez dos quadros PNG.
// ok pisca; rodando varre com os olhos, pulsa a antena e tem a faísca girando;
// falhou balança a cabeça com a antena vermelha; dormindo fecha os olhos e solta Zzz.
import "./PixoAnimado.css";

export type HumorPixo = "ok" | "rodando" | "falhou" | "dormindo";

const ANTENA: Record<HumorPixo, string> = { ok: "#5ee7ff", rodando: "#5ee7ff", falhou: "#ff4d5e", dormindo: "#b9bbe0" };
const OLHO: Record<HumorPixo, string> = { ok: "#5ee7ff", rodando: "#5ee7ff", falhou: "#ff8a95", dormindo: "#5ee7ff" };

export function PixoAnimado({ humor, tam, animado = true }: { humor: HumorPixo; tam: number; animado?: boolean }) {
  const dorme = humor === "dormindo";
  const falhou = humor === "falhou";
  return (
    <svg viewBox="0 0 64 64" width={tam} height={tam} aria-hidden="true" focusable="false"
      className={`pixo-v pixo-${humor} flex-none ${animado ? "" : "pixo-parado"}`}>
      <g className="pixo-corpo">
        <line x1="32" y1="9" x2="32" y2="15" stroke="#c7c9f0" strokeWidth="2.2" strokeLinecap="round" />
        <circle className="pixo-luz" cx="32" cy="7" r="3.4" fill={ANTENA[humor]} />
        <rect x="5.5" y="26" width="5.5" height="13" rx="2.75" fill="#9aa0dd" />
        <rect x="53" y="26" width="5.5" height="13" rx="2.75" fill="#9aa0dd" />
        <rect x="10.5" y="13.5" width="43" height="38" rx="19" fill="#eceefc" />
        <rect x="16.5" y="22" width="31" height="19" rx="9.5" fill="#17193d" />
        <g className="pixo-olhar">
          <g className="pixo-piscar">
            {dorme ? (
              <>
                <rect x="22.5" y="30.6" width="8" height="1.8" rx="0.9" fill={OLHO[humor]} />
                <rect x="33.5" y="30.6" width="8" height="1.8" rx="0.9" fill={OLHO[humor]} />
              </>
            ) : falhou ? (
              <>
                <path d="M23.5 29l5 4m0-4l-5 4M35.5 29l5 4m0-4l-5 4" stroke={OLHO[humor]} strokeWidth="1.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <rect x="23" y="28.5" width="7" height="5" rx="2.5" fill={OLHO[humor]} />
                <rect x="34" y="28.5" width="7" height="5" rx="2.5" fill={OLHO[humor]} />
              </>
            )}
          </g>
        </g>
      </g>
      {humor === "rodando" && (
        <g className="pixo-orbita"><circle cx="58" cy="44" r="2.6" fill="#5ee7ff" /></g>
      )}
      {dorme && (
        <g fill="#b9bbe0" fontFamily="system-ui, sans-serif" fontWeight="700">
          <text className="pixo-z" x="49" y="15" fontSize="7">z</text>
          <text className="pixo-z pixo-z2" x="52" y="11" fontSize="8">z</text>
          <text className="pixo-z pixo-z3" x="55" y="7" fontSize="9">Z</text>
        </g>
      )}
    </svg>
  );
}
