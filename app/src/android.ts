// Emulador de Android: lógica pura (testada em teste/android.test.mjs). A parte que mexe no Windows fica em ponte.ts e no Rust.
export interface EstadoAndroid {
  jdk: boolean; ferramentas: boolean; emulador: boolean; imagem: boolean; preparado: boolean;
  celulares: string[]; ligado: string | null; pronto: boolean; aceleracao: boolean | null;
  /** Só no Linux: o usuário consegue usar o /dev/kvm (grupo kvm)? Ausente ou nulo no Windows. */
  kvm_acesso?: boolean | null;
}
export interface ProgressoAndroid { ativo: boolean; tarefa: string; etapa: string; detalhe: string; erro: string | null; concluida: boolean; inicio?: number; noticia?: number; passo?: number; passos?: number }

export const PERFIS = [
  { id: "celular", rotulo: "Celular", texto: "Pixel 6, tela comum de hoje" },
  { id: "pequeno", rotulo: "Celular pequeno", texto: "Tela pequena, para achar o que estoura" },
  { id: "tablet", rotulo: "Tablet", texto: "Tela grande, para ver o layout largo" },
] as const;
export type PerfilId = (typeof PERFIS)[number]["id"];
export const nomeDoCelular = (perfil: PerfilId): string => `vynx-${perfil}`;
export const rotuloDoCelular = (nome: string): string => PERFIS.find((p) => nomeDoCelular(p.id) === nome)?.rotulo ?? nome;

/** Apps da suíte que têm APK nas releases do GitHub (a Mayvis AI é privada: baixa pela API com o token). */
export interface AppAndroid { id: string; nome: string; repo: string; apk: string; pacote: string; privado?: true }
export const APPS_ANDROID: AppAndroid[] = [
  { id: "venus", nome: "Mayvis AI", repo: "tonysantquees95-code/mayvis-ai", apk: "Venus.apk", pacote: "com.tonimarques.sextafeira", privado: true },
  { id: "vindex", nome: "Vlop Clean", repo: "tonysantquees95-code/vlop-clean", apk: "Vindex.apk", pacote: "tech.vetorial.vindex" },
  { id: "vortex", nome: "RoyalHub", repo: "tonysantquees95-code/royalhub", apk: "Vortex.apk", pacote: "tech.vetorial.vortex" },
  { id: "velox", nome: "15 Browser", repo: "tonysantquees95-code/15-browser", apk: "Velox.apk", pacote: "tech.vetorial.velox" },
  { id: "vyntem", nome: "Vyntenial", repo: "tonysantquees95-code/vyntenial", apk: "Vyntem.apk", pacote: "tech.vetorial.vyntem" },
  { id: "drive", nome: "Vetorial Drive", repo: "tonysantquees95-code/vetorial-drive", apk: "VetorialDrive.apk", pacote: "tech.vetorial.drive" },
];

/** Repositórios da suíte, nome novo e antigo (transição da renomeação de 2026-12-11): APK só daqui. */
const REPOS_DA_SUITE = new Set([
  "mayvis-ai", "venus-core", "vlop-clean", "vindex-", "vindex", "royalhub", "vortex",
  "15-browser", "velox-gaming-search", "vyntenial", "vyntem", "vetorial-drive",
]);

export interface AssetDaRelease { name: string; browser_download_url: string; url?: string }
/** Endereço do APK dentro de uma release do GitHub (null se a release não tem o arquivo esperado). */
export function urlDoApk(assets: AssetDaRelease[] | undefined, apk: string): string | null {
  const a = (assets ?? []).find((x) => x.name.toLowerCase() === apk.toLowerCase());
  if (!a) return null;
  const m = /^https:\/\/github\.com\/tonysantquees95-code\/([^/]+)\/releases\/download\/[^/]+\/([^/?#]+)$/.exec(a.browser_download_url);
  return m && REPOS_DA_SUITE.has(m[1].toLowerCase()) && m[2].toLowerCase() === apk.toLowerCase() ? a.browser_download_url : null;
}

export type PassoAndroid = "preparar" | "celular" | "ligar" | "usar";
/** Em qual passo a pessoa está, para a tela mostrar só o que falta. */
export function passoAtual(e: EstadoAndroid): PassoAndroid {
  if (!e.preparado) return "preparar";
  if (e.celulares.length === 0) return "celular";
  if (!e.ligado) return "ligar";
  return "usar";
}
export const RAM_E_DISCO = "uns 3 GB de internet e 10 GB livres no disco";
/** Resumo curto do estado, para o cartão do Início. */
export function resumo(e: EstadoAndroid | null): string {
  if (!e) return "Procurando o emulador…";
  switch (passoAtual(e)) {
    case "preparar": return "Ainda não preparado: toque para baixar o emulador.";
    case "celular": return "Emulador pronto. Crie o seu primeiro celular virtual.";
    case "ligar": return `${e.celulares.length} ${e.celulares.length === 1 ? "celular virtual" : "celulares virtuais"}, desligado.`;
    default: return e.pronto ? "Celular virtual ligado. Instale um app para testar." : "Celular virtual ligando…";
  }
}

/** Endereço do APK pela API do GitHub (serve para repositório privado, com o token). */
export function urlDaApi(assets: AssetDaRelease[] | undefined, apk: string): string | null {
  const a = (assets ?? []).find((x) => x.name.toLowerCase() === apk.toLowerCase());
  const m = a?.url ? /^https:\/\/api\.github\.com\/repos\/tonysantquees95-code\/([\w.-]+)\/releases\/assets\/\d+$/.exec(a.url) : null;
  return m && REPOS_DA_SUITE.has(m[1].toLowerCase()) ? a!.url! : null;
}

// ---- LDPlayer (emulador leve) ----
export interface EstadoLd { instalado: boolean; caminho: string | null; instancia: boolean; ligada: boolean; pronta: boolean }
export type Motor = "ldplayer" | "oficial";
export const LD_SITE = "https://www.ldplayer.net/";
/**
 * Qual emulador usar ao testar um app: o que a pessoa prefere, se estiver pronto; senão o outro, se estiver pronto; senão nenhum
 * (e a tela diz o que falta). O LDPlayer é o padrão porque é bem mais leve em computador fraco.
 */
export function escolherMotor(preferido: Motor, ldInstalado: boolean, oficialPreparado: boolean): Motor | null {
  const pronto = (m: Motor) => (m === "ldplayer" ? ldInstalado : oficialPreparado);
  if (pronto(preferido)) return preferido;
  const outro: Motor = preferido === "ldplayer" ? "oficial" : "ldplayer";
  return pronto(outro) ? outro : null;
}
/** No Linux só existe o emulador oficial (o LDPlayer é do Windows). */
export function motorParaTestar(noLinux: boolean, preferido: Motor, ldInstalado: boolean, oficialPreparado: boolean): Motor | null {
  return noLinux ? (oficialPreparado ? "oficial" : null) : escolherMotor(preferido, ldInstalado, oficialPreparado);
}
export const COMANDO_KVM = "sudo usermod -aG kvm $USER";
export const motorGuardado = (): Motor => { try { return localStorage.getItem("vynx.android.motor") === "oficial" ? "oficial" : "ldplayer"; } catch { return "ldplayer"; } };
export const guardarMotor = (m: Motor): void => { try { localStorage.setItem("vynx.android.motor", m); } catch { /* sem guardar */ } };
