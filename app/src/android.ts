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

/** Apps da suíte com APK. `servidor` = o nome no servidor do Painel Dev (`/atualizacao?app=`), que entrega a versão mais nova e o SHA-256. */
export interface AppAndroid { id: string; nome: string; servidor: string; pacote: string }
export const APPS_ANDROID: AppAndroid[] = [
  { id: "venus", nome: "Mayvis AI", servidor: "venus", pacote: "com.tonimarques.sextafeira" },
  { id: "vindex", nome: "Vlop Clean", servidor: "vindex-android", pacote: "tech.vetorial.vindex" },
  { id: "vortex", nome: "RoyalHub", servidor: "vortex-android", pacote: "tech.vetorial.vortex" },
  { id: "velox", nome: "15 Browser", servidor: "velox-android", pacote: "tech.vetorial.velox" },
  { id: "vyntem", nome: "Vyntenial", servidor: "vyntem-android", pacote: "tech.vetorial.vyntem" },
  { id: "drive", nome: "Vetorial Drive", servidor: "drive-android", pacote: "tech.vetorial.drive" },
];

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

// ---- LDPlayer (emulador leve) ----
export interface EstadoLd { instalado: boolean; caminho: string | null; instancia: boolean; ligada: boolean; pronta: boolean }
export type Motor = "ldplayer" | "oficial";
export const LD_SITE = "https://www.ldplayer.net/";
export const COMANDO_KVM = "sudo usermod -aG kvm $USER";
export const motorGuardado = (): Motor => { try { return localStorage.getItem("vynx.android.motor") === "oficial" ? "oficial" : "ldplayer"; } catch { return "ldplayer"; } };
export const guardarMotor = (m: Motor): void => { try { localStorage.setItem("vynx.android.motor", m); } catch { /* sem guardar */ } };
