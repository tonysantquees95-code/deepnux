// O Painel Dev oficial (o mesmo site do celular) aberto dentro do DeepNux. Ele se atualiza sozinho: o que muda lá aparece aqui.
export const ORIGEM_DO_PAINEL = "https://tonysantquees95-code.github.io";
export const PAINEL_OFICIAL = `${ORIGEM_DO_PAINEL}/vetorial-dev-center/?deepnux=1`;

/** O painel, de dentro da moldura, só pode pedir uma coisa: abrir um endereço https no navegador do computador. */
export function linkPedido(origem: string, dados: unknown): string | null {
  if (origem !== ORIGEM_DO_PAINEL || !dados || typeof dados !== "object") return null;
  const d = dados as { tipo?: unknown; url?: unknown };
  if (d.tipo !== "deepnux:abrir" || typeof d.url !== "string" || d.url.length > 2000) return null;
  try { const u = new URL(d.url); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; } catch { return null; }
}
