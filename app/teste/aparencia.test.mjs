// Estúdio e Cenas: o que é lido do computador, o que aparece na barra e as cores.
import test from "node:test";
import assert from "node:assert/strict";
import { alternarFav, ler, naBarra, naMesa, PADRAO, variaveis } from "../src/aparencia.ts";

const linux = ["inicio", "terminal", "painel", "documentos", "estudio", "ajustes"];

test("sem nada guardado fica como antes, com o modo leve antigo respeitado", () => {
  assert.deepEqual(ler(null), PADRAO);
  assert.equal(ler(null, true).leve, true);
  assert.deepEqual(naMesa(PADRAO, linux), linux);
  assert.deepEqual(naBarra(PADRAO, linux, []), ["inicio", "terminal", "painel", "documentos"]);
});

test("valor estranho guardado volta ao padrão e nunca vira CSS", () => {
  const a = ler(JSON.stringify({ cena: "x", modo: "url(a)", cantos: 3, temas: { tudo: "red;" }, favs: { foco: ["terminal", "<img>", "ajustes"] } }));
  assert.equal(a.cena, "tudo");
  assert.equal(a.modo, "escuro");
  assert.equal(a.temas.tudo, "deepnux");
  assert.deepEqual(a.favs.foco, ["terminal"]);
  for (const lixo of ["{", "null", "[1]", '"a"']) assert.deepEqual(ler(lixo), PADRAO);
});

test("a cena troca barra e mesa, e o app aberto continua na barra", () => {
  const a = { ...PADRAO, cena: "foco" };
  assert.deepEqual(naMesa(a, linux), ["terminal", "documentos"]);
  assert.deepEqual(naBarra(a, linux, ["painel", "estudio"]), ["terminal", "documentos", "painel"]);
  const b = alternarFav(a, "inicio");
  assert.deepEqual(b.favs.foco, ["inicio", "terminal", "documentos"]);
  assert.deepEqual(alternarFav(b, "inicio").favs.foco, a.favs.foco);
  assert.deepEqual(b.favs.tudo, PADRAO.favs.tudo);
});

test("claro troca as cores de base; escuro devolve as do app", () => {
  assert.equal(variaveis(PADRAO)["--color-fundo"], null);
  assert.equal(variaveis({ ...PADRAO, modo: "claro" })["--color-fundo"], "#eef2f7");
  assert.equal(variaveis(PADRAO)["--radius-xl"], null);
  assert.equal(variaveis({ ...PADRAO, cantos: "retos" })["--radius-xl"], "0.25rem");
});
