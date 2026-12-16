import test from "node:test";
import assert from "node:assert/strict";
import { linkPedido, ORIGEM_DO_PAINEL } from "../src/painelOficial.ts";
import { versaoDoLinux } from "../src/atualizacao.ts";

test("painel oficial: só abre link https pedido pelo próprio painel", () => {
  const m = { tipo: "deepnux:abrir", url: "https://github.com/x" };
  assert.equal(linkPedido(ORIGEM_DO_PAINEL, m), "https://github.com/x");
  assert.equal(linkPedido("https://outro.exemplo", m), null);
  assert.equal(linkPedido(ORIGEM_DO_PAINEL, { ...m, url: "file:///etc/passwd" }), null);
  assert.equal(linkPedido(ORIGEM_DO_PAINEL, { ...m, tipo: "outro" }), null);
  assert.equal(linkPedido(ORIGEM_DO_PAINEL, null), null);
});

test("versão do Linux: tag 1.N com o .deb", () => {
  const r = { tag_name: "1.57", assets: [{ name: "VynxOS.deb" }] };
  assert.equal(versaoDoLinux(r), 57);
  assert.equal(versaoDoLinux({ ...r, assets: [] }), null);
  assert.equal(versaoDoLinux({ ...r, tag_name: "teste" }), null);
  assert.equal(versaoDoLinux([r]), null);
});
