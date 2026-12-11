// Ilha do Pixo: situação e, principalmente, o que chega ao terminal.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appPedido, ATUALIZAR_NO_LINUX, linhaDoTerminal, situacao } from "../src/ilha.ts";

const b = (x = {}) => ({ quebrados: [], rodando: [], semDados: 0, total: 3, ...x });

test("situação nunca diz tudo certo sem leitura", () => {
  assert.equal(situacao(null, false).humor, "dormindo");
  assert.equal(situacao(null, true).humor, "dormindo");
  assert.equal(situacao(b({ quebrados: ["Vynx"], rodando: ["Vortex"] }), true).humor, "falhou");
  assert.equal(situacao(b({ semDados: 1 }), true).titulo, "Leitura incompleta");
  assert.equal(situacao(b(), true).titulo, "Tudo certo");
});

test("leitura incompleta diz quais apps não responderam; sem nenhuma resposta, fala do token", () => {
  const um = situacao(b({ semDados: 1, semResposta: ["Brazzuca"] }), true);
  assert.equal(um.titulo, "Leitura incompleta");
  assert.match(um.detalhe, /Brazzuca/);
  const todos = situacao(b({ semDados: 3, total: 3, semResposta: ["A", "B", "C"] }), true);
  assert.equal(todos.titulo, "GitHub sem resposta");
  assert.match(todos.detalhe, /token/);
  assert.equal(situacao(b({ total: 0 }), true).titulo, "Leitura incompleta");
  // build quebrado ou rodando continua à frente do aviso de leitura
  assert.equal(situacao(b({ semDados: 1, semResposta: ["X"], rodando: ["Y"] }), true).humor, "rodando");
});

test("pedido ao Claude não deixa o shell interpretar nada", () => {
  for (const ataque of ["a'; rm -rf / #", "$(id) `id` && echo x", "-p --dangerously-skip-permissions", "\\'; id; '"]) {
    const linha = linhaDoTerminal(ataque, "claude");
    // troca o claude por printf e deixa o bash de verdade separar os argumentos
    const saida = execFileSync("bash", ["-c", `claude() { printf '%s|' "$@"; }; ${linha}`]).toString();
    assert.equal(saida, `--|${ataque}|`);
  }
});

test("quebra de linha e teclas de controle viram espaço", () => {
  assert.equal(linhaDoTerminal("ls\nrm -rf x\r\u0003", "digitar"), "ls rm -rf x");
  assert.equal(linhaDoTerminal(" \n ", "claude"), "");
});

test("abrir janela só com o nome exato", () => {
  const apps = [{ id: "android", rotulo: "Android" }, { id: "painel", rotulo: "Painel Dev" }];
  assert.equal(appPedido("Abrir o painel dev", apps), "painel");
  assert.equal(appPedido("abrir o android e conserte o erro", apps), null);
});

test("atualizar no Linux: pasta imprevisível, release oficial e SHA-256 conferido antes do sudo", () => {
  assert.match(ATUALIZAR_NO_LINUX, /mktemp -d/);
  assert.match(ATUALIZAR_NO_LINUX, /github\.com\/tonysantquees95-code\/deepnux\/releases\/latest\/download\/VynxOS\.deb/);
  assert.match(ATUALIZAR_NO_LINUX, /sha256/);
  assert.ok(ATUALIZAR_NO_LINUX.indexOf("sha256") < ATUALIZAR_NO_LINUX.indexOf("sudo apt install"));
  assert.ok(!ATUALIZAR_NO_LINUX.includes("vynx/releases"));
  assert.ok(!ATUALIZAR_NO_LINUX.includes("~/.cache/deepnux.deb"));
  // o comando inteiro é sintaxe válida de bash
  execFileSync("bash", ["-n"], { input: ATUALIZAR_NO_LINUX });
});
