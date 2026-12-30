// Meus apps: versão, instalador e o comando que vai ao terminal.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { APPS_LINUX, comandoDeInstalar, comparar, daRelease, doServidor, estadoDoApp, numeros } from "../src/meusapps.ts";

const sha = "a".repeat(64);
const vlop = APPS_LINUX.find((a) => a.repo === "vlop-clean"), browser = APPS_LINUX.find((a) => a.repo === "15-browser");

test("compara versões de números, com ou sem o zero do fim", () => {
  assert.equal(comparar("1.41", "1.41.0"), 0);
  assert.ok(comparar("1.10", "1.9.0") > 0 && comparar("0.2.3", "0.3.0") < 0);
  assert.equal(numeros("pc-1.41"), "1.41");
  const p = { versao: "1.42", url: "", sha256: sha, tamanho: 0 };
  assert.equal(estadoDoApp(undefined, p), "instalar");
  assert.equal(estadoDoApp("1.41.0", p), "atualizar");
  assert.equal(estadoDoApp("1.42.0", p), "abrir");
  assert.equal(estadoDoApp("1.41.0", null), "abrir", "sem saber da versão nova, não manda atualizar");
});

test("do servidor: sem SHA-256 não instala, e o link direto que vence nunca é usado", () => {
  const p = doServidor(vlop, { tag: "1.120", sha256: sha, tamanho: 5, url: "https://outro.lugar/x.deb" });
  assert.equal(p.versao, "1.120");
  assert.match(p.url, /^https:\/\/venus-servidor\.[^/]+\/atualizacao\?app=vindex-linux&baixar=1$/);
  for (const ruim of [null, {}, { tag: "1.1" }, { tag: "1.1", sha256: "x" }, { tag: "x", sha256: sha }]) assert.equal(doServidor(vlop, ruim), null);
});

test("da release pública: só etiqueta de Linux, .deb do próprio repositório e com SHA-256", () => {
  const r = (n, x = {}) => ({ tag_name: `linux-1.${n}`, assets: [{ name: "a.deb", size: 9, digest: `sha256:${sha}`, browser_download_url: `https://github.com/tonysantquees95-code/15-browser/releases/download/linux-1.${n}/Velox-Linux-1.${n}.0.deb` }], ...x });
  assert.equal(daRelease(browser, [r(9), r(11), r(12, { draft: true }), { tag_name: "windows-1.64", assets: [] }]).versao, "1.11");
  const outro = r(20); outro.assets[0].browser_download_url = "https://github.com/alguem/15-browser/releases/download/linux-1.20/x.deb";
  const sem = r(21); sem.assets[0].digest = null;
  assert.equal(daRelease(browser, [outro, sem]), null);
});

test("o comando confere o arquivo antes da senha e é bash válido", () => {
  const c = comandoDeInstalar(doServidor(vlop, { tag: "1.120", sha256: sha }));
  assert.ok(c.indexOf("sha256sum -c") > 0 && c.indexOf("sha256sum -c") < c.indexOf("sudo apt install"));
  assert.match(c, /mktemp -d/);
  execFileSync("bash", ["-n"], { input: c });
  for (const url of ["https://a.b/x'; rm -rf ~ #", "http://a.b/x.deb", "https://a.b/$(id)"]) assert.throws(() => comandoDeInstalar({ versao: "1", url, sha256: sha, tamanho: 0 }));
  assert.throws(() => comandoDeInstalar({ versao: "1", url: "https://a.b/x.deb", sha256: "$(id)", tamanho: 0 }));
});

test("a lista da tela e a do programa nativo são a mesma", () => {
  const rs = readFileSync(new URL("../../desktop/src-tauri/src/apps.rs", import.meta.url), "utf8");
  const nativos = [...rs.match(/PACOTES: \[&str; \d+\] = \[([^\]]+)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(APPS_LINUX.map((a) => a.pacote).sort(), nativos);
});
