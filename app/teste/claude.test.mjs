import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as c from "../src/claude.ts";

const linha = (o) => JSON.stringify(o);
const usa = (id, name, input, pai = null) => linha({ type: "assistant", parent_tool_use_id: pai, message: { content: [{ type: "tool_use", id, name, input }] } });

test("Pixos em paralelo: um por ajudante, cada um de uma cor, e terminam sozinhos", () => {
  let e = c.pedir(c.vazio(), "crie a tela");
  e = c.ler(e, usa("a", "Agent", { description: "Telas" }));
  e = c.ler(e, usa("b", "Task", { description: "Textos" }));
  e = c.ler(e, usa("x", "Write", { file_path: "/h/p/app/tela.tsx", content: "um\n\ndois" }, "a"));
  assert.deepEqual(e.pixos.map((p) => p.nome), ["Telas", "Textos"]);
  assert.notEqual(e.pixos[0].cor, e.pixos[1].cor);
  assert.ok(e.pixos[0].linhas.includes("Criar o arquivo app/tela.tsx") && e.mexeu);
  e = c.ler(e, linha({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "a" }] } }));
  assert.deepEqual(e.pixos.map((p) => p.feito), [true, false]);
  e = c.ler(e, linha({ type: "result", session_id: "s1" }));
  assert.ok(!e.rodando && e.sessao === "s1" && e.pixos.every((p) => p.feito));
});

test("linha estranha não quebra nada", () => {
  const e = c.vazio();
  for (const l of ["", "texto", "[]", "null", linha({ type: "assistant" })]) assert.equal(c.ler(e, l), e);
});

test("commit e push pedem o ok mesmo disfarçados", () => {
  for (const x of ["git commit -m a", "git -C . commit -m a", "cd x && git push origin main", "gh release create 1", "gh pr merge 3"]) assert.ok(c.precisaDoOk(x), x);
  for (const x of ["git status", "git log --oneline", "npm test"]) assert.ok(!c.precisaDoOk(x), x);
  const g = (command) => JSON.parse(c.responderGancho(linha({ type: "control_request", request_id: "r", request: { subtype: "hook_callback", input: { tool_input: { command } } } })));
  assert.equal(g("git push").response.response.hookSpecificOutput.permissionDecision, "ask");
  assert.deepEqual(g("ls").response.response, {});
  assert.equal(c.responderGancho(linha({ type: "result" })), null);
});

test("pedido de permissão entra na fila e a resposta leva o mesmo número", () => {
  const e = c.ler(c.vazio(), linha({ type: "control_request", request_id: "r9", request: { subtype: "can_use_tool", tool_name: "Bash", input: { command: "ls" } } }));
  assert.equal(c.descrever(e.pedidos[0].ferramenta, e.pedidos[0].entrada), "Rodar: ls");
  assert.deepEqual(JSON.parse(c.permitir(e.pedidos[0])).response, { subtype: "success", request_id: "r9", response: { behavior: "allow", updatedInput: { command: "ls" } } });
  assert.equal(JSON.parse(c.negar(e.pedidos[0])).response.response.behavior, "deny");
  assert.equal(c.ler(e, linha({ type: "control_cancel_request", request_id: "r9" })).pedidos.length, 0);
});

test("comandos em português só quando a frase é exata", () => {
  assert.equal(c.comandoDe("Adicionar plugins"), "plugins");
  assert.equal(c.comandoDe("trocar de modo"), "modo");
  assert.equal(c.comandoDe("mudar o modelo."), "modelo");
  assert.equal(c.comandoDe("limpar"), "nova");
  assert.equal(c.comandoDe("crie um modo escuro"), null);
  assert.equal(c.comandoDe("limpar o código do carrinho"), null);
});

test("só o inglês é traduzido", () => {
  assert.ok(c.pareceIngles("I created the new screen and it is ready for you."));
  assert.ok(!c.pareceIngles("Criei a tela nova e ela está pronta para você testar com o botão `the and is`."));
});

test("plugins: instalados primeiro, os de fábrica ficam de fora", () => {
  const l = c.lerPlugins(linha({ installed: [{ id: "x@builtin" }, { id: "a@m", summary: "A" }], available: [{ pluginId: "a@m", name: "a" }, { pluginId: "b@m", name: "b", description: "B" }] }));
  assert.deepEqual(l.map((p) => [p.id, p.instalado]), [["a@m", true], ["b@m", false]]);
});

test("conversa vazia não é guardada", () => {
  assert.equal(c.guardar([], { id: "1", projeto: "", titulo: "", sessao: null, falas: [] }).length, 0);
  assert.equal(c.guardar([], { id: "1", projeto: "", titulo: "", sessao: null, falas: [{ id: 1, de: "eu", texto: "oi" }] })[0].titulo, "oi");
});

test("tradutor local preserva código e marcadores", () => {
  const py = fileURLToPath(new URL("../../desktop/src-tauri/src/traduzir.py", import.meta.url));
  const prova = "import sys,runpy\nm=runpy.run_path(sys.argv[1])\nsys.stdout.write(m['traduzir']('- Run `npm test` now. Then stop.\\n```\\nkeep me\\n```', lambda f:[x.upper() for x in f]))";
  let saida;
  try { saida = execFileSync("python3", ["-I", "-c", prova, py], { encoding: "utf8" }); } catch (e) { if (e.code === "ENOENT") return; throw e; }
  assert.equal(saida.replace(/\r/g, ""), "- RUN `npm test` NOW. THEN STOP.\n```\nkeep me\n```");
});

test("o texto do Claude aparece formatado, sem asteriscos soltos", () => {
  const b = c.formatar("## Pendências\n10. **Renomear os repositórios:** antes\n- rode `git pull`\n```\n**cru**\n```\n2 * 3 e a**b");
  assert.deepEqual(b.map((x) => x.tipo), ["titulo", "linha", "linha", "bloco", "linha"]);
  assert.deepEqual(b[1].trechos, [{ tipo: "texto", texto: "10. " }, { tipo: "negrito", texto: "Renomear os repositórios:" }, { tipo: "texto", texto: " antes" }]);
  assert.deepEqual(b[2].trechos, [{ tipo: "texto", texto: "• rode " }, { tipo: "codigo", texto: "git pull" }]);
  assert.equal(b[3].texto, "**cru**");
  assert.deepEqual(b[4].trechos, [{ tipo: "texto", texto: "2 * 3 e a**b" }]);
});
