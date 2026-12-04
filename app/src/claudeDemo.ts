// Claude de mentira para o navegador e o teste visual: mesmas mensagens do Claude Code, sem chamar ninguém.
import type { Ponte } from "./ponte";

type Parte = Pick<Ponte, "claudeProjetos" | "claudeAbrir" | "claudeEnviar" | "claudeFechar" | "claudeOuvir" | "claudePlugins" | "claudeInstalarPlugin" | "previaLigar" | "previaDesligar" | "tradutorEstado" | "traduzir" | "memoriaAtualizar">;
export function claudeDeDemonstracao(): Parte {
  let vez = 0, ouvir: ((v: number, l: string) => void) | undefined;
  const feitos = new Set<string>();
  const manda = (o: unknown, ms: number) => { const v = vez; setTimeout(() => { if (v === vez) ouvir?.(v, JSON.stringify(o)); }, ms); };
  const usa = (id: string, name: string, input: object, pai: string | null, ms: number) => manda({ type: "assistant", parent_tool_use_id: pai, message: { content: [{ type: "tool_use", id, name, input }] } }, ms);
  const fim = (t: string, ms: number) => { manda({ type: "assistant", message: { content: [{ type: "text", text: t }] } }, ms); manda({ type: "result", session_id: "00000000-0000-4000-8000-000000000000" }, ms + 20); };
  return {
    claudeProjetos: async () => ["", "vindex", "vynx"],
    memoriaAtualizar: async () => true,
    claudeAbrir: async (v) => { vez = v; },
    claudeEnviar: async (linha) => {
      const m = JSON.parse(linha);
      if (m.type === "control_response") return fim("Simulação: nada foi enviado ao GitHub.", 100);
      if (m.type !== "user") return;
      const pedido: string = m.message.content;
      if (pedido.startsWith("Testei a prévia")) return manda({ type: "control_request", request_id: "ok1", request: { subtype: "can_use_tool", tool_name: "Bash", input: { command: "git commit -m \"Tela de novo pedido\"" } } }, 100);
      usa("a", "Agent", { description: "Pixo das telas" }, null, 30);
      usa("b", "Agent", { description: "Pixo dos textos" }, null, 40);
      usa("a1", "Write", { file_path: "/projeto/app/pedido.tsx", content: "<main class=\"pedido\">\n  <input name=\"cliente\" />\n</main>" }, "a", 80);
      usa("b1", "Edit", { file_path: "/projeto/app/textos.ts", new_string: "titulo: \"Novo pedido\"" }, "b", 90);
      if (pedido.includes("devagar")) return;
      fim("Pronto. Role, toque e digite na **prévia**.\n- Tela `pedido.tsx` criada", 900);
    },
    claudeFechar: async () => { vez++; },
    claudeOuvir: async (aoLinha) => { ouvir = aoLinha; return () => { ouvir = undefined; }; },
    claudePlugins: async () => JSON.stringify({ installed: [...feitos].map((id) => ({ id, summary: "Instalado" })), available: [{ pluginId: "frontend-design@exemplo", name: "frontend-design", description: "Ajuda no visual das telas" }, { pluginId: "revisor@exemplo", name: "revisor", description: "Procura erros antes de subir" }] }),
    claudeInstalarPlugin: async (id) => { feitos.add(id); },
    previaLigar: async () => "about:blank",
    previaDesligar: async () => {},
    tradutorEstado: async () => false,
    traduzir: async (t) => t,
  };
}
