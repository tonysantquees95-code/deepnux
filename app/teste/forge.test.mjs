// Projetos e builds que vêm do servidor do Painel Dev: só os dados prontos, nunca o token do GitHub.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { faltaEnviar, frase, juntar, lerBuilds, lerProjetos } from "../src/forge.ts";

const SRC = join(import.meta.dirname, "../src");
const repo = (completo, enviadoEm, x = {}) => ({ completo, nome: completo.split("/")[1], enviadoEm, privado: true, ...x });

test("projetos: os mais mexidos primeiro, sem arquivado nem nome estranho", () => {
  const l = lerProjetos({ repos: [repo("a/velho", "2026-01-01T00:00:00Z"), repo("a/novo", "2026-12-01T00:00:00Z"), repo("a/parado", "2026-12-02T00:00:00Z", { arquivado: true }), repo("a/b/c", "x"), repo("../../x", "x"), null, "x"] });
  assert.deepEqual(l.map((p) => p.nome), ["novo", "velho"]);
  for (const lixo of [null, {}, { repos: "x" }, []]) assert.deepEqual(lerProjetos(lixo), []);
});

test("se o servidor mandasse um token por engano, ele não passaria daqui", () => {
  const t = "ghp_" + "a".repeat(36);
  const saida = JSON.stringify([lerProjetos({ token: t, repos: [repo("a/b", "2026-12-01T00:00:00Z", { token: t, url: `https://x:${t}@github.com/a/b` })] }), lerBuilds({ token: t, itens: [{ repo: "a/b", token: t, build: { estado: "verde", url: `https://${t}@github.com/a/b`, token: t } }] })]);
  assert.ok(!saida.includes(t));
  assert.deepEqual(Object.keys(lerProjetos({ repos: [repo("a/b", "")] })[0]).sort(), ["completo", "descricao", "nome", "privado", "quando"]);
});

test("o app nunca pede o token do GitHub ao servidor e não guarda token nenhum", () => {
  const arquivos = (p) => readdirSync(p).flatMap((n) => { const c = join(p, n); return statSync(c).isDirectory() ? arquivos(c) : /\.tsx?$/.test(n) ? [c] : []; });
  for (const f of arquivos(SRC)) {
    const t = readFileSync(f, "utf8");
    assert.ok(!/["'`]\/id\/github\b/.test(t), `${f} pede o token do servidor`);
    // o nome antigo só pode aparecer para ser apagado
    if (t.includes("vynx.github.token")) assert.ok(/conta\.ts$/.test(f) && t.includes('removeItem("vynx.github.token")') && !/setItem\("vynx\.github/.test(t), `${f} usa o token antigo`);
  }
  // quem fala com o servidor usa só a sessão do Vetorial ID
  const nuvem = readFileSync(join(SRC, "nuvem.ts"), "utf8");
  assert.ok(nuvem.includes("Bearer ${s.token}") && nuvem.includes("sessaoGuardada()") && !nuvem.includes("vynx.github.token"));
});

test("builds: quebrado primeiro, depois o que está rodando; sem build fica de fora", () => {
  const b = (estado, atualizadoEm = "2026-12-01T00:00:00Z") => ({ estado, atualizadoEm, nome: "App", mensagem: "x", url: "https://github.com/a/b/actions/runs/1" });
  const l = lerBuilds({ itens: [{ repo: "a/ok", build: b("verde") }, { repo: "a/roda", build: b("rodando") }, { repo: "a/ruim", build: b("falhou") }, { repo: "a/nada", build: null }, { repo: "a/x", build: b("outro") }] });
  assert.deepEqual(l.map((x) => x.repo), ["a/ruim", "a/roda", "a/ok"]);
  assert.equal(lerBuilds({ itens: [{ repo: "a/b", build: { ...b("verde"), url: "javascript:alert(1)" } }] })[0].link, "");
});

test("cada projeto acha a sua cópia pelo endereço, não pelo nome da pasta", () => {
  const p = lerProjetos({ repos: [repo("Toni/vlop-clean", "2026-12-01T00:00:00Z"), repo("Toni/marvin", "2026-11-01T00:00:00Z")] });
  const c = (pasta, origem, x = {}) => ({ pasta, origem, ramo: "main", mudados: 0, a_enviar: 0, atras: 0, ...x });
  const l = juntar(p, [c("pasta-antiga", "toni/Vlop-Clean", { mudados: 3 }), c("rascunho", "")]);
  assert.deepEqual(l.map((x) => [x.nome, x.copia?.pasta ?? null]), [["vlop-clean", "pasta-antiga"], ["marvin", null], ["rascunho", "rascunho"]]);
  assert.equal(frase(l[0].copia), "3 arquivos para enviar");
  assert.ok(faltaEnviar(l[0].copia) && !faltaEnviar(l[2].copia));
  assert.equal(frase(c("x", "a/b", { a_enviar: 1 })), "Mudanças gravadas, falta enviar");
  assert.equal(frase(c("x", "a/b")), "Cópia no computador em dia");
});
