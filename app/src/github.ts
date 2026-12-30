// Contas pequenas sobre o GitHub, usadas em várias telas (testadas em teste/github.test.mjs).
export type EstadoDaRodada = "ok" | "falhou" | "rodando" | "cancelado";

/** Token do GitHub: só letras, números, _ e - (tokens clássicos e "fine-grained"). Nada de espaço nem aspas. */
export const tokenValido = (t: string): boolean => /^[A-Za-z0-9_\-]{20,255}$/.test(t.trim());

export function tempoRelativo(iso: string, agora: number = Date.now()): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const min = Math.max(0, Math.round((agora - t) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  return `há ${Math.round(h / 24)} d`;
}

export const tamanhoLegivel = (b: number): string => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : b >= 1024 ? `${Math.round(b / 1024)} KB` : b > 0 ? `${b} B` : "");

/**
 * Liga o git deste computador à conta do GitHub, uma vez só (Linux). Texto fixo: quem entra na conta é a pessoa, no
 * navegador, pelo programa oficial do GitHub (gh); o DeepNux não vê nem guarda senha ou token.
 */
export const LIGAR_GITHUB = "(command -v gh >/dev/null || sudo apt install -y gh) && gh auth login --hostname github.com --web && gh auth setup-git --hostname github.com";
/** O erro do projetos.rs que a ligação acima resolve. */
export const faltaLigarGitHub = (erro: string): boolean => /ligado à sua conta|não achou esse projeto/.test(erro);
