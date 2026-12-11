// Primeira abertura: conhecer as funções, entender as permissões e aceitar os termos.
// Mudou o texto dos termos: suba VERSAO_DOS_TERMOS e a pessoa aceita de novo.
import type { NomeTour } from "./icones.tsx";
import { NO_LINUX } from "./sistema.ts";
export const VERSAO_DOS_TERMOS = 6;
const CHAVE_TERMOS = "vynx.termos";
const CHAVE_TOUR = "vynx.tour";

export interface PassoDoTour { icone: NomeTour; titulo: string; texto: string; como?: string[] }

const TOUR_LINUX: PassoDoTour[] = [
  { icone: "terminal", titulo: "DeepNux no Linux", texto: "Aqui o DeepNux roda direto no seu computador: o terminal, o Claude e o Painel Dev num lugar só.", como: ["Em Terminal, toque em Conectar.", "O que rodar ali mexe nos seus arquivos de verdade."] },
  { icone: "entrada", titulo: "Caixa de entrada", texto: "Mandou no celular, chegou no DeepNux. O que vier passa pelo servidor da Vetorial até este computador baixar.", como: ["Abra a Caixa de entrada na barra de baixo.", "Nada abre sozinho: toque em Abrir ou em Copiar texto.", "No celular, abra a página /enviar/ do servidor, entre com o Vetorial ID e mande o texto, o link ou o arquivo."] },
  { icone: "claude", titulo: "Claude ao vivo", texto: "Peça em português, veja os Pixos trabalhando e teste a prévia antes de aprovar.", como: ["Escolha o projeto, escreva o pedido e toque em Pedir.", "Commit e envio só saem com o seu ok.", "Escreva modo, modelo ou plugins para abrir as opções."] },
  { icone: "laboratorio", titulo: "Pixo, no alto da tela", texto: "A ilha do Pixo avisa quando um build falha e leva os seus pedidos direto ao terminal.", como: ["Toque no Pixo, escreva o que quer e toque em Enviar.", "O Claude pede permissão antes de alterar algo: leia antes de aceitar.", "Para atualizar o DeepNux, toque no Pixo e em Atualizar o DeepNux."] },
  { icone: "android", titulo: "Emulador de Android", texto: "Teste os apps Android num celular virtual, sem instalar no telefone. Usa o emulador do Google, configurado leve para computador fraco.", como: ["Abra a aba Android e aceite a licença.", "Toque em Preparar emulador (baixa uns 3 GB, só uma vez).", "Se o aviso de virtualização aparecer, rode o comando que ele mostra e entre de novo na sessão.", "Crie um celular virtual, ligue e toque em Instalar e abrir."] },
  { icone: "painel", titulo: "Painel Dev", texto: "Veja os seus repositórios do GitHub, as builds que quebraram e os últimos resultados.", como: ["O token fica só neste computador, nunca vai para os servidores da Vetorial."] },
  { icone: "documentos", titulo: "Documentos e uso do computador", texto: "Vlop Clean (PDF e documentos) numa janela do DeepNux. No canto de cima, abaixo da data, você vê o uso do processador, da placa de vídeo e da memória em tempo real.", como: ["Toque na faixa para ver os detalhes.", "Conte o que achou em Ajustes › Enviar feedback."] },
  { icone: "documentos", titulo: "Estúdio e Cenas", texto: "Deixe a tela do seu jeito e troque de ambiente com um toque.", como: ["Abra o menu no alto e toque em Estúdio.", "Na mesa, escolha a cena: Tudo, Programar, Testar ou Foco.", "No Pixo há uma lista de atalhos do terminal."] },
];

const TOUR_WINDOWS: PassoDoTour[] = [
  { icone: "laboratorio", titulo: "Bem-vindo ao DeepNux", texto: "O espaço seguro para quem desenvolve: teste programas e projetos sem sujar o seu computador e sem mexer nos seus arquivos.", como: ["Deslize ou toque em Próximo para conhecer.", "Dá para rever esta apresentação em Ajustes › Como o DeepNux funciona."] },
  { icone: "laboratorio", titulo: "Pixo, no alto da tela", texto: "A ilha do Pixo avisa quando um build falha e leva os seus pedidos direto ao terminal do laboratório.", como: ["Toque no Pixo, escreva o que quer e toque em Enviar.", "O pedido roda só no Linux isolado do laboratório."] },
  { icone: "caixa", titulo: "Laboratório descartável", texto: "Cada teste roda num Linux isolado, criado em segundos. Quando terminar, é só descartar: não sobra nada.", como: ["Em Laboratório, toque em Criar laboratório e dê um nome.", "O laboratório nasce sem acesso aos arquivos do Windows.", "Terminou? Toque em Descartar e ele some por inteiro."] },
  { icone: "android", titulo: "Emulador de Android", texto: "Teste os apps Android num celular virtual, sem instalar no telefone. O DeepNux baixa e prepara tudo para você.", como: ["Abra a aba Android e aceite a licença.", "Toque em Preparar emulador (baixa uns 3 GB, só uma vez).", "Crie um celular virtual, ligue e instale um app."] },
  { icone: "painel", titulo: "Painel Dev", texto: "Veja os seus repositórios do GitHub, as builds que quebraram e os últimos resultados, num lugar só.", como: ["Cole o seu token do GitHub uma vez.", "O token fica só neste computador, nunca vai para os servidores da Vetorial."] },
  { icone: "documentos", titulo: "Ferramentas da suíte", texto: "Vlop Clean (PDF e documentos) e 15 Browser Pro (navegador) já têm atalho aqui, e o app Arquivos mostra os seus projetos. Em cima você vê o uso do processador, da placa de vídeo e da memória.", como: ["Toque na faixa do topo para ver detalhes e liberar memória.", "F11 liga e desliga a tela cheia."] },
  { icone: "documentos", titulo: "Estúdio e Cenas", texto: "Deixe a tela do seu jeito e troque de ambiente com um toque.", como: ["Abra o menu no alto e toque em Estúdio.", "Na mesa, escolha a cena: Tudo, Programar, Testar ou Foco.", "No Pixo há uma lista de atalhos do terminal."] },
  { icone: "foguete", titulo: "Fase de testes", texto: "O DeepNux está no começo. Estão a caminho: atualizador de drivers, Vetorial Office e a versão em ISO para instalar como sistema.", como: ["Conte o que achou em Ajustes › Enviar feedback."] },
];

export const TOUR: PassoDoTour[] = NO_LINUX ? TOUR_LINUX : TOUR_WINDOWS;

const TERMOS_WINDOWS: { titulo: string; texto: string }[] = [
  { titulo: "1. O que é o DeepNux", texto: "O DeepNux é um conjunto de ferramentas para desenvolvedores da Vetorial Tech: laboratórios isolados para testar programas e um painel de acompanhamento de projetos. Nesta fase ele está em testes (beta): pode ter erros, mudar e ficar fora do ar sem aviso." },
  { titulo: "2. Laboratórios", texto: "Os laboratórios usam o WSL2 do Windows. Eles nascem sem acesso aos arquivos e programas do Windows, mas continuam sendo ambientes de teste, não uma garantia de segurança total: não rode ali código que você não pode arriscar, e mantenha o Windows e o WSL atualizados. Descartar um laboratório apaga tudo o que está dentro dele, sem volta." },
  { titulo: "3. Seu token do GitHub", texto: "Você entra no DeepNux com o seu Vetorial ID (e-mail e senha, enviados só ao servidor da Vetorial Tech para conferir a conta). O token do GitHub fica somente neste computador e é usado apenas para falar com o GitHub: se você colar um token, ele nunca é enviado a ninguém; se for a conta de administração da Vetorial Tech, o app recebe do servidor um token de somente leitura ao entrar. Ao sair do Vetorial ID, o token é apagado deste computador." },
  { titulo: "4. Emulador de Android", texto: "O emulador baixa, direto das fontes oficiais, um Java (Microsoft) e as ferramentas do Android (Google), que têm as próprias licenças; você aceita a licença do Android SDK antes do download. Tudo fica na sua pasta de usuário, e os apps instalados no celular virtual vêm das versões publicadas no GitHub. O emulador usa bastante memória, processador e disco (uns 10 GB)." },
  { titulo: "5. Uso responsável", texto: "Você é responsável pelo que executa nos seus laboratórios. É proibido usar o DeepNux para atacar sistemas de terceiros, espalhar código malicioso ou qualquer atividade ilegal." },
  { titulo: "6. Privacidade", texto: "O DeepNux não envia o conteúdo dos seus laboratórios nem dos seus repositórios para a Vetorial Tech. Só o feedback que você escolher enviar e a verificação de novas versões passam pelo nosso servidor." },
  { titulo: "7. Garantias", texto: "O DeepNux é oferecido como está, sem garantia de funcionamento contínuo. A Vetorial Tech não se responsabiliza por perdas de dados em laboratórios descartados nem por problemas causados por programas testados dentro deles." },
  { titulo: "8. Mudanças", texto: "Estes termos podem mudar. Quando mudarem, o DeepNux pede que você aceite de novo antes de continuar." },
];

// no Linux não há laboratório: as cláusulas 1, 2, 4, 5, 6 e 7 mudam
const TROCAS_LINUX: Record<number, { titulo: string; texto: string }> = {
  0: { titulo: "1. O que é o DeepNux", texto: "O DeepNux é um conjunto de ferramentas para desenvolvedores da Vetorial Tech: terminal, Claude e um painel de acompanhamento de projetos. Nesta fase ele está em testes (beta): pode ter erros, mudar e ficar fora do ar sem aviso." },
  1: { titulo: "2. Terminal sem isolamento", texto: "No Linux o terminal do DeepNux é o do seu computador, com o seu usuário. Tudo o que você ou o Claude rodarem ali pode ler, alterar e apagar os seus arquivos. Não há laboratório isolado: leia cada pedido de permissão e tenha cópia do que é importante." },
  3: { titulo: "4. Programas de terceiros", texto: "O Claude Code é da Anthropic, tem os próprios termos e só é instalado se você pedir e confirmar no terminal. O que você escreve no Claude ao vivo e os arquivos que ele lê vão para a Anthropic, pela sua conta. Plugins e o tradutor local (Argos/CTranslate2) são de terceiros e só são instalados se você pedir. O emulador de Android baixa, direto das fontes oficiais, um Java (Microsoft) e as ferramentas do Android (Google), que têm as próprias licenças; você aceita a licença do Android SDK antes do download. Tudo fica na sua pasta de usuário (~/.local/share/deepnux/android) e usa a virtualização do processador (/dev/kvm)." },
  4: { titulo: "5. Uso responsável", texto: "Você é responsável pelo que executa no seu computador. É proibido usar o DeepNux para atacar sistemas de terceiros, espalhar código malicioso ou qualquer atividade ilegal." },
  5: { titulo: "6. Privacidade", texto: "O DeepNux não envia o conteúdo dos seus arquivos nem dos seus repositórios para a Vetorial Tech. Pelo nosso servidor passam o feedback que você escolher enviar, a verificação de novas versões e o que você mandar para a Caixa de entrada (guardado até este computador baixar, no máximo 7 dias)." },
  6: { titulo: "7. Garantias", texto: "O DeepNux é oferecido como está, sem garantia de funcionamento contínuo. A Vetorial Tech não se responsabiliza por perdas de dados causadas por comandos executados no seu computador." },
};
export const TERMOS = NO_LINUX ? TERMOS_WINDOWS.map((t, i) => TROCAS_LINUX[i] ?? t) : TERMOS_WINDOWS;

export const termosAceitos = (): boolean => { try { return localStorage.getItem(CHAVE_TERMOS) === String(VERSAO_DOS_TERMOS); } catch { return false; } };
export const aceitarTermos = (): void => { try { localStorage.setItem(CHAVE_TERMOS, String(VERSAO_DOS_TERMOS)); } catch { /* sem armazenamento: pede de novo */ } };
export const tourVisto = (): boolean => { try { return localStorage.getItem(CHAVE_TOUR) === "1"; } catch { return false; } };
export const marcarTourVisto = (): void => { try { localStorage.setItem(CHAVE_TOUR, "1"); } catch { /* ok */ } };
/** Precisa mostrar a apresentação (tour + permissões + termos) antes de usar? */
export const precisaApresentar = (): boolean => !termosAceitos() || !tourVisto();
