// Em que sistema o app está rodando. No Linux o DeepNux roda direto no computador (sem laboratório WSL).
// No navegador e no teste visual vale a demonstração: localStorage "vynx.demo.sistema" = "linux".
const detectar = (): boolean => {
  try {
    if (typeof window === "undefined") return false;
    if ("__TAURI_INTERNALS__" in window) return /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
    return localStorage.getItem("vynx.demo.sistema") === "linux";
  } catch { return false; }
};
export const NO_LINUX = detectar();
/** Nome fixo do "terminal deste computador" (no Linux não há laboratórios). */
export const ESTE_COMPUTADOR = "local";
