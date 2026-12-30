// Estúdio e Cenas: o que é lido do computador, o que aparece na barra e as cores.
import test from "node:test";
import assert from "node:assert/strict";
import { alternarFav, ler, naBarra, PADRAO, TEMAS, variaveis } from "../src/aparencia.ts";

const linux = ["inicio", "terminal", "painel", "vindex", "estudio", "ajustes"];

test("sem nada guardado fica como antes, com o modo leve antigo respeitado", () => {
  assert.deepEqual(ler(null), PADRAO);
  assert.equal(ler(null, true).leve, true);
  assert.deepEqual(naBarra(PADRAO, linux, []), linux);
});

test("valor estranho guardado volta ao padrão e nunca vira CSS", () => {
  const a = ler(JSON.stringify({ cena: "x", modo: "url(a)", cantos: 3, temas: { tudo: "red;" }, versao: 2, favs: { foco: ["terminal", "<img>"] } }));
  assert.equal(a.cena, "tudo");
  assert.equal(a.modo, "escuro");
  assert.equal(a.temas.tudo, "deepnux");
  assert.deepEqual(a.favs.foco, ["terminal"]);
  for (const lixo of ["{", "null", "[1]", '"a"']) assert.deepEqual(ler(lixo), PADRAO);
});

test("a cena troca a barra, e o app aberto continua na barra", () => {
  const a = { ...PADRAO, cena: "foco" };
  assert.deepEqual(naBarra(a, linux, ["painel"]), ["inicio", "terminal", "vindex", "ajustes", "painel"]);
  const b = alternarFav(a, "painel");
  assert.deepEqual(b.favs.foco, ["inicio", "projetos", "terminal", "painel", "vindex", "ajustes"]);
  assert.deepEqual(alternarFav(b, "painel").favs.foco, a.favs.foco);
  assert.deepEqual(b.favs.tudo, PADRAO.favs.tudo);
});

test("claro troca as cores de base; escuro devolve as do app", () => {
  assert.equal(variaveis(PADRAO)["--color-fundo"], null);
  assert.equal(variaveis({ ...PADRAO, modo: "claro" })["--color-fundo"], "#dfe7ef");
  assert.equal(variaveis(PADRAO)["--radius-xl"], null);
  assert.equal(variaveis({ ...PADRAO, cantos: "retos" })["--radius-xl"], "0.25rem");
});

test("quem já tinha a barra arrumada ganha os apps novos sem perder a escolha", () => {
  const a = ler(JSON.stringify({ papel: "banner", favs: { tudo: ["inicio", "terminal"], foco: [] } }));
  assert.deepEqual(a.favs.tudo, ["inicio", "projetos", "muse", "terminal", "meusapps", "estudio", "ajustes"]);
  assert.equal(a.papel, "nucleo", "o banner antigo virou o papel Núcleo");
  // quem usava Documentos fica com o Vlop Clean no lugar; quem não usava não ganha nada
  const antes = (l) => ler(JSON.stringify({ versao: 2, favs: { tudo: l } })).favs.tudo;
  assert.deepEqual(antes(["terminal", "documentos"]), ["terminal", "vindex"]);
  assert.deepEqual(antes(["terminal"]), ["terminal"]);
  assert.deepEqual(ler(JSON.stringify({ versao: 3, favs: { tudo: ["terminal", "documentos"] } })).favs.tudo, ["terminal"]);
  const depois = ler(JSON.stringify({ ...a, favs: { ...a.favs, tudo: ["terminal"] } }));
  assert.deepEqual(depois.favs.tudo, ["terminal"], "depois da mudança, vale só o que a pessoa escolher");
});

test("computador fraco começa com a barra sólida, mas a escolha da pessoa vence", () => {
  assert.equal(ler(null, false, true).barra, "solida");
  assert.equal(ler(JSON.stringify({ barra: "vidro" }), false, true).barra, "vidro");
});

test("texto sobre a cor do tema dá para ler, no escuro e no claro", () => {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [nome, t] of Object.entries(TEMAS)) {
    assert.ok(razao(t.neon, "#0a0f15") >= 4.5, `${nome} no escuro`);
    assert.ok(razao(t.claro, "#dfe7ef") >= 4.5 && razao(t.claro, "#ffffff") >= 4.5, `${nome} no claro: ${razao(t.claro, "#dfe7ef").toFixed(2)}`);
  }
});
