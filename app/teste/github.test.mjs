import test from "node:test";
import assert from "node:assert/strict";
import { faltaLigarGitHub, LIGAR_GITHUB, tamanhoLegivel, tempoRelativo, tokenValido } from "../src/github.ts";

test("token: aceita formatos do GitHub e recusa espaço, aspas e curto demais", () => {
  assert.ok(tokenValido("ghp_abcdefghijklmnopqrstuvwxyz0123456789"));
  assert.ok(tokenValido("github_pat_11ABCDEFG0abcdefghijklmn_xyz"));
  assert.ok(!tokenValido("curto"));
  assert.ok(!tokenValido("ghp_abc def ghijklmnopqrstuvwxyz0123"));
  assert.ok(!tokenValido('ghp_"abcdefghijklmnopqrstuvwxyz0123'));
});

test("tempo relativo", () => {
  const agora = Date.parse("2026-11-23T12:00:00Z");
  assert.equal(tempoRelativo("2026-11-23T11:59:50Z", agora), "agora");
  assert.equal(tempoRelativo("2026-11-23T11:30:00Z", agora), "há 30 min");
  assert.equal(tempoRelativo("2026-11-23T09:00:00Z", agora), "há 3 h");
  assert.equal(tempoRelativo("2026-11-20T12:00:00Z", agora), "há 3 d");
  assert.equal(tempoRelativo("lixo", agora), "");
});

test("tamanho", () => { assert.equal(tamanhoLegivel(3145728), "3.0 MB"); });

test("o botão Ligar o GitHub só aparece quando a conta é o que falta", () => {
  // as mesmas frases que o Rust devolve (projetos.rs, traduzir)
  assert.ok(faltaLigarGitHub("O GitHub não aceitou: o git deste computador ainda não está ligado à sua conta com licença para isto."));
  assert.ok(faltaLigarGitHub("Error: O GitHub não achou esse projeto com a sua conta."));
  assert.ok(!faltaLigarGitHub("Sem internet.") && !faltaLigarGitHub(""));
});

test("ligar o GitHub usa o programa oficial, em uma linha, sem token e sem mexer em outra conta", () => {
  assert.ok(!/[\n\r]/.test(LIGAR_GITHUB) && !/token|curl|wget/i.test(LIGAR_GITHUB));
  assert.ok(LIGAR_GITHUB.includes("gh auth login --hostname github.com --web") && LIGAR_GITHUB.endsWith("gh auth setup-git --hostname github.com"));
});
