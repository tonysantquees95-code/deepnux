import test from "node:test";
import assert from "node:assert/strict";
import { lerItens, tamanho, MAX_ARQUIVO } from "../src/entrada.ts";

test("lista só aceita itens no formato esperado", () => {
  const bom = { id: "ab12", nome: "a.txt", tipo: "arquivo", bytes: 3, criado: 1 };
  assert.deepEqual(lerItens([bom, null, { ...bom, id: "../x" }, { ...bom, tipo: "programa" }, { ...bom, bytes: MAX_ARQUIVO + 1 }, { ...bom, nome: 5 }]), [bom]);
  assert.deepEqual(lerItens("x"), []);
});

test("tamanho em português", () => {
  assert.deepEqual([tamanho(500), tamanho(2048), tamanho(1.5 * 1024 ** 2), tamanho(100 * 1024 ** 2)], ["500 B", "2 KB", "1,5 MB", "100 MB"]);
});
