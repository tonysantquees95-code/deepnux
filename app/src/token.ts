// Token do GitHub que a própria pessoa colou em Builds e testes (opcional): fica só neste computador.
const CHAVE = "vynx.github.token";
export const lerToken = (): string => { try { return localStorage.getItem(CHAVE) ?? ""; } catch { return ""; } };
export const guardarToken = (t: string): void => { try { if (t) localStorage.setItem(CHAVE, t); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } };
