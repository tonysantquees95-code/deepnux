// Nomes dos projetos da suíte para a tela: o repositório tem nome técnico, a pessoa lê o nome do app.
const NOMES: Record<string, string> = {
  "mayvis-ai": "Mayvis AI", "vlop-clean": "Vlop Clean", royalhub: "RoyalHub", "15-browser": "15 Browser", vyntenial: "Vyntenial", "vetorial-drive": "Vetorial Drive",
  brazzuca: "Brazzuca", aetheris: "Aetheris", deepnux: "DeepNux", marvin: "Marvin", wittly: "Wittly", mudanux: "Mudanux", "token-facil": "Token Fácil",
  "vibemusic-hub": "VibeMusic Hub", "longboard-serra": "Longboard Serra", voxix: "Voxix", "vetorial-one": "Vetorial One", "vetorial-dev-center": "Painel Dev",
  "vetorial-cerebro": "Second brain", "vetorial-servidor": "Servidor da Vetorial",
};
/** Nome do app; repositório desconhecido vira texto legível, sem inventar nome. */
export function nomeBonito(repo: string): string {
  const r = repo.split("/").pop() ?? repo;
  const n = NOMES[r.toLowerCase()];
  if (n) return n;
  const t = r.replace(/[-_]+/g, " ").trim();
  return t ? t[0]!.toUpperCase() + t.slice(1) : r;
}
/** Desenho em `marca/apps/` (o Painel Dev tem o nome do app, não o do repositório). */
export const arquivoDoIcone = (repo: string): string => { const r = (repo.split("/").pop() ?? "").toLowerCase(); return r === "vetorial-dev-center" ? "painel-dev" : r; };
