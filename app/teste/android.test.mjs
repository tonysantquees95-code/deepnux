import test from "node:test";
import assert from "node:assert/strict";
import { APPS_ANDROID, COMANDO_KVM, PERFIS, motorParaTestar, nomeDoCelular, passoAtual, resumo, rotuloDoCelular, urlDaApi, urlDoApk } from "../src/android.ts";

const base = { jdk: true, ferramentas: true, emulador: true, imagem: true, preparado: true, celulares: [], ligado: null, pronto: false, aceleracao: true };

test("passos: preparar → celular → ligar → usar", () => {
  assert.equal(passoAtual({ ...base, preparado: false, imagem: false }), "preparar");
  assert.equal(passoAtual(base), "celular");
  assert.equal(passoAtual({ ...base, celulares: ["vynx-celular"] }), "ligar");
  assert.equal(passoAtual({ ...base, celulares: ["vynx-celular"], ligado: "emulator-5554" }), "usar");
});

test("resumo do cartão do Início", () => {
  assert.match(resumo(null), /Procurando/);
  assert.match(resumo({ ...base, preparado: false }), /Ainda não preparado/);
  assert.match(resumo({ ...base, celulares: ["a", "b"] }), /2 celulares virtuais/);
  assert.match(resumo({ ...base, celulares: ["a"], ligado: "emulator-5554", pronto: false }), /ligando/);
  assert.match(resumo({ ...base, celulares: ["a"], ligado: "emulator-5554", pronto: true }), /Instale um app/);
});

test("nomes dos celulares batem com o que o Rust aceita (vynx- + minúsculas)", () => {
  for (const p of PERFIS) assert.match(nomeDoCelular(p.id), /^vynx-[a-z0-9-]+$/);
  assert.equal(rotuloDoCelular("vynx-tablet"), "Tablet");
  assert.equal(rotuloDoCelular("vynx-outro"), "vynx-outro");
});

test("apps: pacote tech.vetorial.*, repositório da conta e APK .apk, sem repetição", () => {
  const ids = APPS_ANDROID.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of APPS_ANDROID) {
    // a Mayvis AI (privada) é a única com outro pacote, e só ela baixa pela API com o token
    if (a.id === "venus") { assert.equal(a.pacote, "com.tonimarques.sextafeira"); assert.equal(a.privado, true); }
    else { assert.match(a.pacote, /^tech\.vetorial\.[a-z0-9]+$/); assert.ok(!a.privado); }
    assert.match(a.repo, /^tonysantquees95-code\/[A-Za-z0-9_.-]+$/);
    assert.match(a.apk, /\.apk$/);
  }
});

test("urlDaApi só aceita endereço da API de release da conta", () => {
  const ok = [{ name: "Venus.apk", browser_download_url: "x", url: "https://api.github.com/repos/tonysantquees95-code/mayvis-ai/releases/assets/99" }];
  // nome antigo do repositório, na transição
  assert.ok(urlDaApi([{ name: "Venus.apk", browser_download_url: "x", url: "https://api.github.com/repos/tonysantquees95-code/Venus-core/releases/assets/99" }], "Venus.apk"));
  assert.equal(urlDaApi(ok, "Venus.apk"), ok[0].url);
  assert.equal(urlDaApi([{ name: "Venus.apk", browser_download_url: "x", url: "https://evil.com/repos/tonysantquees95-code/V/releases/assets/9" }], "Venus.apk"), null);
  assert.equal(urlDaApi(ok, "Outro.apk"), null);
});

test("urlDoApk só aceita o arquivo esperado, vindo de release da conta", () => {
  const ok = { name: "Vindex.apk", browser_download_url: "https://github.com/tonysantquees95-code/vlop-clean/releases/download/1.9/Vindex.apk" };
  assert.equal(urlDoApk([{ name: "x.txt", browser_download_url: "https://github.com/a" }, ok], "vindex.apk"), ok.browser_download_url);
  // nome antigo do repositório, na transição
  assert.ok(urlDoApk([{ name: "Vindex.apk", browser_download_url: "https://github.com/tonysantquees95-code/Vindex-/releases/download/1.9/Vindex.apk" }], "Vindex.apk"));
  assert.equal(urlDoApk([], "Vindex.apk"), null);
  assert.equal(urlDoApk(undefined, "Vindex.apk"), null);
  assert.equal(urlDoApk([{ name: "Vindex.apk", browser_download_url: "https://evil.com/x/releases/download/1/Vindex.apk" }], "Vindex.apk"), null);
  assert.equal(urlDoApk([{ name: "Vindex.apk", browser_download_url: "https://github.com/tonysantquees95-code/qualquer/releases/download/1.9/Vindex.apk" }], "Vindex.apk"), null);
});

import { escolherMotor } from "../src/android.ts";
test("escolher o emulador: o preferido se estiver pronto, senão o outro, senão nenhum", () => {
  assert.equal(escolherMotor("ldplayer", true, true), "ldplayer");
  assert.equal(escolherMotor("ldplayer", false, true), "oficial");
  assert.equal(escolherMotor("oficial", true, false), "ldplayer");
  assert.equal(escolherMotor("oficial", false, false), null);
});

test("repositório novo, arquivo publicado continua o mesmo na transição", () => {
  const de = (id) => APPS_ANDROID.find((a) => a.id === id);
  assert.deepEqual([de("vindex").repo, de("vindex").apk], ["tonysantquees95-code/vlop-clean", "Vindex.apk"]);
  assert.deepEqual([de("velox").nome, de("velox").repo, de("velox").apk], ["15 Browser", "tonysantquees95-code/15-browser", "Velox.apk"]);
});

test("motor: no Linux só existe o emulador oficial (o LDPlayer é do Windows)", () => {
  assert.equal(motorParaTestar(true, "ldplayer", true, true), "oficial");
  assert.equal(motorParaTestar(true, "ldplayer", true, false), null);
  assert.equal(motorParaTestar(false, "ldplayer", true, true), "ldplayer");
  assert.equal(motorParaTestar(false, "oficial", true, false), "ldplayer");
});

test("kvm: o comando mostrado só mexe no grupo do próprio usuário", () => {
  assert.equal(COMANDO_KVM, "sudo usermod -aG kvm $USER");
});
