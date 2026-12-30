// Pedido de outra tela para o Claude ao vivo: abrir uma conversa, um projeto ou deixar um texto pronto. Nada é enviado sem o toque da pessoa.
export interface PedidoAoClaude { conversa?: string; projeto?: string; texto?: string }
let guardado: PedidoAoClaude | null = null;
const ouvintes = new Set<() => void>();
export function pedirAoClaude(p: PedidoAoClaude): void { guardado = p; ouvintes.forEach((f) => f()); }
export function pegarPedido(): PedidoAoClaude | null { const p = guardado; guardado = null; return p; }
export function ouvirPedidos(f: () => void): () => void { ouvintes.add(f); return () => { ouvintes.delete(f); }; }
