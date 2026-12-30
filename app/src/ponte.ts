// Ponte com o Windows (Tauri). No navegador e no teste visual vale o modo de demonstração, que só mexe na memória.
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { claudeDeDemonstracao } from "./claudeDemo";
import { PREFIXO, type EstadoWsl } from "./laboratorio";
import type { Metricas } from "./metricas";
import type { Copia } from "./forge";
import type { EstadoLd, EstadoAndroid, ProgressoAndroid, PerfilId } from "./android";

export const ehTauri = (): boolean => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export interface EstadoAtualizacao { ativo: boolean; baixado: number; total: number; pronto: boolean; erro: string | null }

export interface Mudancas { ramo: string; arquivos: string[]; segredos: string[]; a_enviar: number }

export interface Ponte {
  estadoWsl(): Promise<EstadoWsl>;
  criarLaboratorio(base: string, nome: string): Promise<void>;
  descartarLaboratorio(nome: string): Promise<void>;
  abrirTerminal(nome: string): Promise<void>;
  instalarClaude(nome: string): Promise<void>;
  importarProjetos(nome: string, token: string): Promise<string>;
  importarCancelar(nome: string): Promise<void>;
  metricas(): Promise<Metricas>;
  liberarRam(encerrarLabs: boolean): Promise<string>;
  externoInstalado(id: "vindex" | "velox"): Promise<boolean>;
  externoAbrir(id: "vindex" | "velox"): Promise<void>;
  telaCheia(ativar: boolean): Promise<boolean>;
  telaCheiaEstado(): Promise<boolean>;
  projetosListar(nome: string): Promise<string[]>;
  pastaAbrir(nome: string): Promise<void>;
  /** Recebe as linhas do andamento da importação; devolve a função que para de ouvir. */
  importarOuvir(aoLinha: (linha: string) => void): Promise<() => void>;
  abrirLink(url: string): Promise<void>;
  // Terminal do laboratório (dentro de uma janela do DeepNux)
  /** `aba` identifica a sessão (nunca se repete); `projeto` é a pasta em ~/vetorial onde ela começa (só Linux, "" = a própria). */
  terminalAbrir(aba: number, nome: string, projeto: string, colunas: number, linhas: number): Promise<void>;
  terminalEscrever(aba: number, dados: string): Promise<void>;
  terminalTamanho(aba: number, colunas: number, linhas: number): Promise<void>;
  terminalFechar(aba: number): Promise<void>;
  /** Recebe a saída de todas as abas; devolve a função que para de ouvir. */
  terminalOuvir(aoSaida: (aba: number, bytes: Uint8Array) => void, aoFim: (aba: number) => void): Promise<() => void>;
  // Projetos do GitHub: as cópias em ~/vetorial (só Linux)
  projetosCopias(): Promise<Copia[]>;
  projetoBaixar(completo: string): Promise<Copia>;
  projetoAtualizar(pasta: string): Promise<Copia>;
  projetoMudancas(pasta: string): Promise<Mudancas>;
  projetoEnviar(pasta: string, recado: string, ramo: string): Promise<Copia>;
  // Meus apps (só Linux): [pacote, versão] dos instalados
  appsInstalados(): Promise<[string, string][]>;
  appAbrir(pacote: string): Promise<void>;
  // Claude ao vivo (só Linux)
  claudeProjetos(): Promise<string[]>;
  claudeAbrir(vez: number, projeto: string, modo: string, modelo: string, retomar: string | null, equipe: boolean): Promise<void>;
  claudeEnviar(linha: string): Promise<void>;
  claudeFechar(): Promise<void>;
  memoriaAtualizar(): Promise<boolean>;
  // Caixa de entrada (só Linux): grava em Downloads/DeepNux e devolve o nome que ficou
  entradaSalvar(nome: string, dados: Uint8Array): Promise<string>;
  /** Abre o arquivo se for de um tipo seguro (senão, só a pasta e devolve false). Nome vazio = a pasta. */
  entradaAbrir(nome: string): Promise<boolean>;
  claudeOuvir(aoLinha: (vez: number, linha: string) => void, aoFim: (vez: number, motivo: string) => void): Promise<() => void>;
  claudePlugins(): Promise<string>;
  claudeInstalarPlugin(id: string): Promise<void>;
  previaLigar(projeto: string): Promise<string>;
  previaDesligar(): Promise<void>;
  tradutorEstado(): Promise<boolean>;
  traduzir(texto: string): Promise<string>;
  // Atualização por dentro
  atualizarBaixar(url: string, tamanho: number, sha256: string): Promise<void>;
  atualizarProgresso(): Promise<EstadoAtualizacao>;
  atualizarInstalar(): Promise<void>;
  // Emulador de Android
  androidEstado(): Promise<EstadoAndroid>;
  androidProgresso(): Promise<ProgressoAndroid>;
  androidPreparar(): Promise<void>;
  androidCriar(perfil: PerfilId): Promise<string>;
  androidLigar(nome: string): Promise<void>;
  androidDesligar(): Promise<void>;
  androidInstalar(app: string, pacote: string, sha256: string): Promise<void>;
  androidCaptura(): Promise<string>;
  // LDPlayer (emulador leve)
  ldEstado(): Promise<EstadoLd>;
  ldLigar(): Promise<void>;
  ldDesligar(): Promise<void>;
  ldTestar(app: string, pacote: string, sha256: string): Promise<void>;
}

const real: Ponte = {
  estadoWsl: () => invoke<EstadoWsl>("estado_wsl"),
  criarLaboratorio: (base, nome) => invoke("criar_laboratorio", { base, nome }),
  descartarLaboratorio: (nome) => invoke("descartar_laboratorio", { nome }),
  abrirTerminal: (nome) => invoke("abrir_terminal", { nome }),
  instalarClaude: (nome) => invoke("instalar_claude", { nome }),
  importarProjetos: (nome, token) => invoke("importar_projetos", { nome, token }),
  importarCancelar: (nome) => invoke("importar_cancelar", { nome }),
  metricas: () => invoke<Metricas>("metricas"),
  liberarRam: (encerrarLabs) => invoke<string>("liberar_ram", { encerrarLabs }),
  externoInstalado: (id) => invoke<boolean>("externo_instalado", { id }),
  externoAbrir: (id) => invoke("externo_abrir", { id }),
  telaCheia: (ativar) => invoke<boolean>("tela_cheia", { ativar }),
  telaCheiaEstado: () => invoke<boolean>("tela_cheia_estado"),
  projetosListar: (nome) => invoke<string[]>("projetos_listar", { nome }),
  pastaAbrir: (nome) => invoke("pasta_abrir", { nome }),
  abrirLink: (url) => invoke("abrir_link", { url }),
  importarOuvir: async (aoLinha) => await listen<string>("importar-linha", (e) => aoLinha(String(e.payload))),
  terminalAbrir: (aba, nome, projeto, colunas, linhas) => invoke("terminal_abrir", { aba, nome, projeto, colunas, linhas }),
  terminalEscrever: (aba, dados) => invoke("terminal_escrever", { aba, dados }),
  terminalTamanho: (aba, colunas, linhas) => invoke("terminal_tamanho", { aba, colunas, linhas }),
  terminalFechar: (aba) => invoke("terminal_fechar", { aba }),
  projetosCopias: () => invoke("projetos_copias"),
  projetoBaixar: (completo) => invoke("projeto_baixar", { completo }),
  projetoAtualizar: (pasta) => invoke("projeto_atualizar", { pasta }),
  projetoMudancas: (pasta) => invoke("projeto_mudancas", { pasta }),
  projetoEnviar: (pasta, recado, ramo) => invoke("projeto_enviar", { pasta, recado, ramo }),
  appsInstalados: () => invoke("apps_instalados"),
  appAbrir: (pacote) => invoke("app_abrir", { pacote }),
  claudeProjetos: () => invoke("claude_projetos"),
  claudeAbrir: (vez, projeto, modo, modelo, retomar, equipe) => invoke("claude_abrir", { vez, projeto, modo, modelo, retomar, equipe }),
  claudeEnviar: (linha) => invoke("claude_enviar", { linha }),
  claudeFechar: () => invoke("claude_fechar"),
  memoriaAtualizar: () => invoke("memoria_atualizar"),
  entradaSalvar: (nome, dados) => invoke("entrada_salvar", dados, { headers: { nome: encodeURIComponent(nome) } }),
  entradaAbrir: (nome) => invoke("entrada_abrir", { nome }),
  claudeOuvir: async (aoLinha, aoFim) => {
    const a = await listen<[number, string]>("claude-linha", (e) => aoLinha(...e.payload));
    const b = await listen<[number, string]>("claude-fim", (e) => aoFim(...e.payload));
    return () => { a(); b(); };
  },
  claudePlugins: () => invoke("claude_plugins"),
  claudeInstalarPlugin: (id) => invoke("claude_instalar_plugin", { id }),
  previaLigar: (projeto) => invoke("previa_ligar", { projeto }),
  previaDesligar: () => invoke("previa_desligar"),
  tradutorEstado: () => invoke("tradutor_estado"),
  traduzir: (texto) => invoke("traduzir", { texto }),
  terminalOuvir: async (aoSaida, aoFim) => {
    const a = await listen<[number, number[]]>("terminal-saida", (e) => aoSaida(e.payload[0], new Uint8Array(e.payload[1])));
    const b = await listen<number>("terminal-fim", (e) => aoFim(e.payload));
    return () => { a(); b(); };
  },
  atualizarBaixar: (url, tamanho, sha256) => invoke("atualizar_baixar", { url, tamanho, sha256 }),
  atualizarProgresso: () => invoke<EstadoAtualizacao>("atualizar_progresso"),
  atualizarInstalar: () => invoke("atualizar_instalar"),
  androidEstado: () => invoke<EstadoAndroid>("android_estado"),
  androidProgresso: () => invoke<ProgressoAndroid>("android_progresso"),
  androidPreparar: () => invoke("android_preparar", { aceitouLicenca: true }),
  androidCriar: (perfil) => invoke<string>("android_criar", { perfil }),
  androidLigar: (nome) => invoke("android_ligar", { nome }),
  androidDesligar: () => invoke("android_desligar"),
  androidInstalar: (app, pacote, sha256) => invoke("android_instalar", { app, pacote, sha256 }),
  androidCaptura: () => invoke<string>("android_captura"),
  ldEstado: () => invoke<EstadoLd>("ld_estado"),
  ldLigar: () => invoke("ld_ligar"),
  ldDesligar: () => invoke("ld_desligar"),
  ldTestar: (app, pacote, sha256) => invoke("ld_testar", { app, pacote, sha256 }),
};

/** Demonstração: o estado do WSL vem de localStorage "vynx.demo.wsl" (o teste visual usa isso). */
function demo(): Ponte {
  let distros: { nome: string; estado: string; versao: number }[] = [{ nome: "Ubuntu", estado: "Running", versao: 2 }];
  let instalado = true;
  try { const d = JSON.parse(localStorage.getItem("vynx.demo.wsl") ?? "null"); if (d) { instalado = d.instalado !== false; distros = d.distros ?? distros; } } catch { /* usa o padrão */ }
  const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  // Android simulado: localStorage "vynx.demo.android" = {preparado, celulares, ligado, pronto}
  let a: EstadoAndroid = { jdk: false, ferramentas: false, emulador: false, imagem: false, preparado: false, celulares: [], ligado: null, pronto: false, aceleracao: true, kvm_acesso: null };
  try { const d = JSON.parse(localStorage.getItem("vynx.demo.android") ?? "null"); if (d) { const p = d.preparado === true; a = { ...a, jdk: p, ferramentas: p, emulador: p, imagem: p, preparado: p, celulares: d.celulares ?? [], ligado: d.ligado ? "emulator-5554" : null, pronto: d.pronto === true }; } } catch { /* usa o padrão */ }
  let cheia = false;
  // LDPlayer simulado: localStorage "vynx.demo.ld" = {instalado, instancia, ligada, pronta}
  let ld: EstadoLd = { instalado: false, caminho: null, instancia: false, ligada: false, pronta: false };
  try { const d = JSON.parse(localStorage.getItem("vynx.demo.ld") ?? "null"); if (d) ld = { ...ld, instalado: d.instalado === true, caminho: d.instalado === true ? "C:\\LDPlayer\\LDPlayer9\\ldconsole.exe" : null, instancia: d.instancia === true, ligada: d.ligada === true, pronta: d.pronta === true }; } catch { /* usa o padrão */ }
  const ouvintes: { saida?: (aba: number, b: Uint8Array) => void; fim?: (aba: number) => void; importar?: (l: string) => void } = {};
  // cópias simuladas: localStorage "vynx.demo.copias" = lista no formato de Copia
  let copias: Copia[] = [];
  try { copias = JSON.parse(localStorage.getItem("vynx.demo.copias") ?? "[]"); } catch { /* nenhuma */ }
  const semGitHub = () => { if (localStorage.getItem("vynx.demo.github") === "desligado") throw "O GitHub não aceitou: o git deste computador ainda não está ligado à sua conta com licença para isto."; };
  const mudarCopia = (c: Copia): Copia => { copias = [...copias.filter((x) => x.pasta !== c.pasta), c]; return { ...c }; };
  const txt = (t: string) => new TextEncoder().encode(t);
  let au: EstadoAtualizacao = { ativo: false, baixado: 0, total: 0, pronto: false, erro: null };
  let prog: ProgressoAndroid = { ativo: false, tarefa: "", etapa: "", detalhe: "", erro: null, concluida: false };
  const tarefaDemo = async (tarefa: string, etapas: string[], fim: () => void) => {
    prog = { ativo: true, tarefa, etapa: etapas[0], detalhe: "", erro: null, concluida: false };
    for (const e of etapas) { prog = { ...prog, etapa: e, detalhe: "[=====     ] 40% Downloading" }; await espera(500); }
    fim(); prog = { ativo: false, tarefa, etapa: "Pronto", detalhe: "", erro: null, concluida: true };
  };
  return {
    androidEstado: async () => ({ ...a, celulares: [...a.celulares] }),
    androidProgresso: async () => prog,
    androidPreparar: async () => { void tarefaDemo("preparar", ["Baixando o Java…", "Baixando o emulador e a imagem do Android…"], () => { a = { ...a, jdk: true, ferramentas: true, emulador: true, imagem: true, preparado: true }; }); },
    androidCriar: async (perfil) => { await espera(300); const n = `vynx-${perfil}`; a = { ...a, celulares: [...new Set([...a.celulares, n])] }; return n; },
    androidLigar: async () => { a = { ...a, ligado: "emulator-5554", pronto: false }; setTimeout(() => { a = { ...a, pronto: true }; }, 800); },
    androidDesligar: async () => { a = { ...a, ligado: null, pronto: false }; },
    androidInstalar: async () => { void tarefaDemo("instalar", ["Baixando o APK…", "Instalando no celular virtual…"], () => {}); },
    ldEstado: async () => ({ ...ld }),
    ldLigar: async () => { void tarefaDemo("ld-ligar", ["Criando o celular virtual do DeepNux no LDPlayer…", "Ligando o LDPlayer…"], () => { ld = { ...ld, instancia: true, ligada: true, pronta: true }; }); },
    ldDesligar: async () => { ld = { ...ld, ligada: false, pronta: false }; },
    ldTestar: async () => { void tarefaDemo("ld-testar", ["Baixando o APK…", "Ligando o LDPlayer…", "Instalando no LDPlayer…", "Abrindo o app…"], () => { ld = { ...ld, instancia: true, ligada: true, pronta: true }; }); },
    androidCaptura: async () => "C:\\Users\\você\\Pictures\\DeepNux\\captura-demo.png",
    estadoWsl: async () => ({ instalado, virtualizacao: instalado ? true : null, distros: [...distros] }),
    criarLaboratorio: async (_b, nome) => { await espera(600); distros = [...distros, { nome: PREFIXO + nome, estado: "Stopped", versao: 2 }]; },
    descartarLaboratorio: async (nome) => { await espera(300); distros = distros.filter((d) => d.nome !== PREFIXO + nome); },
    abrirTerminal: async () => { /* só no Windows */ },
    instalarClaude: async () => { /* só no Windows */ },
    importarProjetos: async () => {
      const nomes = ["venus-core", "vindex", "vortex", "voxix", "vynx"];
      ouvintes.importar?.("Etapa 1 de 4: Preparando as ferramentas do laboratório (git, curl, jq)"); await espera(300);
      ouvintes.importar?.("Etapa 2 de 4: Conferindo a internet e a sua conta do GitHub"); await espera(300);
      ouvintes.importar?.(`Achei ${nomes.length} projetos na conta demo.`);
      ouvintes.importar?.("Etapa 3 de 4: Baixando os projetos, um por um");
      for (let i = 0; i < nomes.length; i++) { await espera(350); ouvintes.importar?.(`[${i + 1}/${nomes.length}] ${nomes[i]}`); }
      return "Pronto: 5 projetos em /root/projetos. Abra o Claude e digite /projetos.";
    },
    importarCancelar: async () => { /* só no Windows */ },
    metricas: async () => { const t = Date.now() / 1000; return { cpu: Math.round(35 + 30 * Math.sin(t / 5)), ram_usada_mb: 5600, ram_total_mb: 8192, gpu: Math.round(20 + 15 * Math.sin(t / 7)) }; },
    liberarRam: async (e) => { await espera(500); return `${e ? 1 : 0} laboratório(s) encerrado(s). Memória liberada: 420 MB.`; },
    externoInstalado: async (id) => { try { return localStorage.getItem(`vynx.demo.${id}`) === "1"; } catch { return false; } },
    externoAbrir: async () => { /* só no Windows */ },
    telaCheia: async (ativar) => { cheia = ativar; return cheia; },
    telaCheiaEstado: async () => cheia,
    projetosListar: async () => { try { return JSON.parse(localStorage.getItem("vynx.demo.projetos") ?? "[]"); } catch { return []; } },
    pastaAbrir: async () => { /* só no Windows */ },
    importarOuvir: async (aoLinha) => { ouvintes.importar = aoLinha; return () => { ouvintes.importar = undefined; }; },
    entradaSalvar: async (nome) => nome,
    entradaAbrir: async (nome) => !/\.(sh|desktop)$/i.test(nome),
    abrirLink: async (url) => { window.open(url, "_blank", "noopener"); },
    ...claudeDeDemonstracao(),
    terminalAbrir: async (aba, nome, projeto) => { const pasta = projeto ? `~/vetorial/${projeto}` : "~/vetorial"; setTimeout(() => ouvintes.saida?.(aba, txt(nome === "local" ? `Terminal de demonstração.\r\nvoce@computador:${pasta}$ ` : `Terminal de demonstração do laboratório ${nome}.\r\nNo Windows isto é o Linux de verdade.\r\nroot@${nome}:~# `)), 50); },
    terminalEscrever: async (aba, dados) => { ouvintes.saida?.(aba, txt(dados.replace(/\r/g, "\r\n"))); },
    terminalTamanho: async () => { /* só no Linux */ },
    terminalFechar: async () => { /* nada aberto de verdade */ },
    terminalOuvir: async (aoSaida, aoFim) => { ouvintes.saida = aoSaida; ouvintes.fim = aoFim; return () => { ouvintes.saida = undefined; ouvintes.fim = undefined; }; },
    projetosCopias: async () => copias.map((c) => ({ ...c })),
    projetoBaixar: async (completo) => { await espera(1200); semGitHub(); return mudarCopia({ pasta: completo.split("/")[1]!, origem: completo, ramo: "main", mudados: 0, a_enviar: 0, atras: 0 }); },
    projetoAtualizar: async (pasta) => { await espera(400); return mudarCopia({ ...copias.find((c) => c.pasta === pasta)!, atras: 0 }); },
    projetoMudancas: async (pasta) => ({ ramo: "main", arquivos: ["app/src/telas/Pdf.tsx", "app/src/index.css", "app/teste/pdf.test.mjs"].slice(0, copias.find((c) => c.pasta === pasta)?.mudados ?? 0), segredos: [], a_enviar: 0 }),
    projetoEnviar: async (pasta) => { await espera(900); semGitHub(); return mudarCopia({ ...copias.find((c) => c.pasta === pasta)!, mudados: 0, a_enviar: 0 }); },
    appsInstalados: async () => { try { return JSON.parse(localStorage.getItem("vynx.demo.apps") ?? "[]"); } catch { return []; } },
    appAbrir: async () => { /* só no Linux */ },
    atualizarBaixar: async (_u, tamanho) => {
      const total = tamanho || 50_000_000; au = { ativo: true, baixado: 0, total, pronto: false, erro: null };
      const passo = () => { if (au.baixado >= total) { au = { ...au, ativo: false, pronto: true }; return; } au = { ...au, baixado: Math.min(total, au.baixado + total / 5) }; setTimeout(passo, 300); };
      setTimeout(passo, 300);
    },
    atualizarProgresso: async () => au,
    atualizarInstalar: async () => { /* só no Windows */ },
  };
}

export const ponte: Ponte = ehTauri() ? real : demo();
