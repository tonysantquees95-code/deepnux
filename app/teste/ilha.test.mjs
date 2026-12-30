// Ilha do Pixo: situação e, principalmente, o que chega ao terminal.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appPedido, ATUALIZAR_NO_LINUX, linhaDoTerminal, resumirBuilds, situacao } from "../src/ilha.ts";

const b = (x = {}) => ({ quebrados: [], rodando: [], total: 3, ...x });

test("situação nunca diz tudo certo sem leitura", () => {
  assert.equal(situacao(null).humor, "dormindo");
  assert.equal(situacao(null, "Sem conexão com o servidor.").detalhe, "Sem conexão com o servidor.");
  assert.equal(situacao(b({ quebrados: ["DeepNux"], rodando: ["RoyalHub"] })).humor, "falhou");
  assert.equal(situacao(b({ total: 0 })).titulo, "Leitura incompleta");
  assert.equal(situacao(b(), "Sem conexão com o servidor.").titulo, "Leitura incompleta", "leitura velha não vira tudo certo");
  assert.equal(situacao(b({ rodando: ["Marvin"] }), "Sem conexão").humor, "rodando");
  assert.equal(situacao(b()).titulo, "Tudo certo");
});

test("o resumo da ilha sai dos builds do servidor", () => {
  assert.deepEqual(resumirBuilds([{ nome: "Wittly", estado: "falhou" }, { nome: "Marvin", estado: "rodando" }, { nome: "15 Browser", estado: "ok" }]), { quebrados: ["Wittly"], rodando: ["Marvin"], total: 3 });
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
