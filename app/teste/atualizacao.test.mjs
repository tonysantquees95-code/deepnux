import test from "node:test";
import assert from "node:assert/strict";
import { versaoValida } from "../src/atualizacao.ts";

const ok = { numero: 12, notas: "x", tamanho: 10, sha256: "a".repeat(64), url: "https://github.com/tonysantquees95-code/deepnux/releases/download/1.12/VynxSetup.exe" };

test("atualização: só a release oficial do DeepNux (repo novo ou antigo), com SHA-256 obrigatório", () => {
  assert.equal(versaoValida(ok)?.numero, 12);
  assert.equal(versaoValida({ ...ok, url: "https://github.com/tonysantquees95-code/vynx/releases/download/1.12/VynxSetup.exe" })?.numero, 12);
  assert.equal(versaoValida({ ...ok, url: "https://github.com/tonysantquees95-code/royalhub/releases/download/1.12/VynxSetup.exe" }), null);
  assert.equal(versaoValida({ ...ok, url: "https://github.com/outra-pessoa/deepnux/releases/download/1.12/VynxSetup.exe" }), null);
  assert.equal(versaoValida({ ...ok, url: "https://github.com/tonysantquees95-code/deepnux/releases/download/1.12/Outro.exe" }), null);
  assert.equal(versaoValida({ ...ok, url: ok.url + "?x=1" }), null);
  assert.equal(versaoValida({ ...ok, sha256: "" }), null);
  assert.equal(versaoValida({ ...ok, sha256: "zzz" }), null);
  assert.equal(versaoValida(null), null);
});
