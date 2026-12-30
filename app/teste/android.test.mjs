import test from "node:test";
import assert from "node:assert/strict";
import { APPS_ANDROID, COMANDO_KVM, PERFIS, nomeDoCelular, passoAtual, resumo, rotuloDoCelular } from "../src/android.ts";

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

test("apps: pacote da suíte e o nome no servidor, no formato que o Rust aceita, sem repetição", () => {
  assert.equal(new Set(APPS_ANDROID.map((a) => a.id)).size, APPS_ANDROID.length);
  assert.equal(new Set(APPS_ANDROID.map((a) => a.servidor)).size, APPS_ANDROID.length);
  for (const a of APPS_ANDROID) {
    if (a.id === "venus") assert.equal(a.pacote, "com.tonimarques.sextafeira"); // a única com outro pacote
    else assert.match(a.pacote, /^tech\.vetorial\.[a-z0-9]+$/);
    assert.match(a.servidor, /^[a-z0-9][a-z0-9-]{0,39}$/);
  }
});

test("kvm: o comando mostrado só mexe no grupo do próprio usuário", () => {
  assert.equal(COMANDO_KVM, "sudo usermod -aG kvm $USER");
});
