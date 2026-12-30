// Primeira abertura: conhecer as funções, entender as permissões e aceitar os termos.
// Mudou o texto dos termos: suba VERSAO_DOS_TERMOS e a pessoa aceita de novo.
import type { NomeTour } from "./icones.tsx";
import { NO_LINUX } from "./sistema.ts";
import { guardaLocal } from "./vetorial-kit/armazenamento.ts";
import { registroDoGuia } from "./vetorial-kit/boasvindas.ts";
export const VERSAO_DOS_TERMOS = 9;
const CHAVE_TERMOS = "vynx.termos";
const CHAVE_TOUR = "vynx.tour";

export interface PassoDoTour { icone: NomeTour; titulo: string; texto: string; como?: string[] }

const TOUR_LINUX: PassoDoTour[] = [
  { icone: "terminal", titulo: "DeepNux no Linux", texto: "Aqui o DeepNux roda direto no seu computador: o terminal, o Claude e o Painel Dev num lugar só.", como: ["Em Terminal, use uma aba para o Claude e outra para os seus comandos.", "O que rodar ali mexe nos seus arquivos de verdade."] },
  { icone: "projetos", titulo: "Projetos do GitHub", texto: "Os seus projetos aparecem com o Vetorial ID, pelo mesmo servidor do Painel Dev. O computador só guarda uma cópia do que você está mexendo.", como: ["Em Projetos, toque no Claude para baixar e começar.", "Em Enviar, confira os arquivos e o destino antes de mandar.", "Para projeto privado, toque em Ligar o GitHub uma vez, em Ajustes."] },
  { icone: "meusapps", titulo: "Meus apps e Muse", texto: "Instale e atualize os apps da suíte por aqui. O Muse abre no navegador do computador.", como: ["O instalador é conferido antes de rodar.", "A senha é pedida no Terminal, nunca nesta janela."] },
  { icone: "entrada", titulo: "Caixa de entrada", texto: "Mandou no celular, chegou no DeepNux. O que vier passa pelo servidor da Vetorial até este computador baixar.", como: ["Abra a Caixa de entrada na barra de baixo.", "Nada abre sozinho: toque em Abrir ou em Copiar texto.", "No celular, toque em Compartilhar e escolha Enviar ao DeepNux. Só isso."] },
  { icone: "claude", titulo: "Claude ao vivo", texto: "Peça em português, veja os Pixos trabalhando e teste a prévia antes de aprovar.", como: ["Escolha o projeto, escreva o pedido e toque em Pedir.", "Commit e envio só saem com o seu ok.", "Escreva modo, modelo ou plugins para abrir as opções."] },
  { icone: "laboratorio", titulo: "Pixo, no alto da tela", texto: "A ilha do Pixo avisa quando um build falha e leva os seus pedidos direto ao terminal.", como: ["Toque no Pixo, escreva o que quer e toque em Enviar.", "O Claude pede permissão antes de alterar algo: leia antes de aceitar.", "Para atualizar o DeepNux, toque no Pixo e em Atualizar o DeepNux."] },
  { icone: "android", titulo: "Emulador de Android", texto: "Teste os apps Android num celular virtual, sem instalar no telefone. Usa o emulador do Google, configurado leve para computador fraco.", como: ["Abra a aba Android e aceite a licença.", "Toque em Preparar emulador (baixa uns 3 GB, só uma vez).", "Se o aviso de virtualização aparecer, rode o comando que ele mostra e entre de novo na sessão.", "Crie um celular virtual, ligue e toque em Instalar e abrir."] },
  { icone: "painel", titulo: "Painel Dev", texto: "Veja os seus repositórios do GitHub, as builds que quebraram e os últimos resultados.", como: ["É o mesmo painel do celular, com os links e os instaladores.", "Os últimos builds também aparecem na mesa, e o Pixo avisa quando um falha."] },
  { icone: "vindex", titulo: "Vlop Clean e uso do computador", texto: "O Vlop Clean (PDF, documentos e limpeza) abre pela barra de baixo, na janela dele. No alto você vê o uso do processador e da memória em tempo real.", como: ["Toque na faixa para ver os detalhes.", "Conte o que achou em Ajustes › Enviar feedback ou reportar um erro."] },
  { icone: "estudio", titulo: "Estúdio e Cenas", texto: "Deixe a tela do seu jeito e troque de ambiente com um toque.", como: ["Abra o menu no alto e toque em Estúdio para trocar a cor e o papel de parede.", "Puxe o canto de uma janela para mudar o tamanho.", "Na mesa, escolha a cena: Tudo, Programar, Testar ou Foco.", "No Pixo há uma lista de atalhos do terminal."] },
];

const TOUR_WINDOWS: PassoDoTour[] = [
  { icone: "laboratorio", titulo: "Bem-vindo ao DeepNux", texto: "O espaço seguro para quem desenvolve: teste programas e projetos sem sujar o seu computador e sem mexer nos seus arquivos.", como: ["Deslize ou toque em Próximo para conhecer.", "Dá para rever esta apresentação em Ajustes › Como o DeepNux funciona."] },
  { icone: "laboratorio", titulo: "Pixo, no alto da tela", texto: "A ilha do Pixo avisa quando um build falha e leva os seus pedidos direto ao terminal do laboratório.", como: ["Toque no Pixo, escreva o que quer e toque em Enviar.", "O pedido roda só no Linux isolado do laboratório."] },
  { icone: "caixa", titulo: "Laboratório descartável", texto: "Cada teste roda num Linux isolado, criado em segundos. Quando terminar, é só descartar: não sobra nada.", como: ["Em Laboratório, toque em Criar laboratório e dê um nome.", "O laboratório nasce sem acesso aos arquivos do Windows.", "Terminou? Toque em Descartar e ele some por inteiro."] },
  { icone: "android", titulo: "Emulador de Android", texto: "Teste os apps Android num celular virtual, sem instalar no telefone. O DeepNux baixa e prepara tudo para você.", como: ["Abra a aba Android e aceite a licença.", "Toque em Preparar emulador (baixa uns 3 GB, só uma vez).", "Crie um celular virtual, ligue e instale um app."] },
  { icone: "painel", titulo: "Painel Dev", texto: "Veja os seus repositórios do GitHub, as builds que quebraram e os últimos resultados, num lugar só.", como: ["A janela Projetos e o Pixo leem o GitHub com o seu Vetorial ID.", "É o mesmo painel do celular, com os links e os instaladores."] },
  { icone: "vindex", titulo: "Ferramentas da suíte", texto: "Vlop Clean (PDF e documentos) e 15 Browser Pro (navegador) já têm atalho aqui, e o app Arquivos mostra os seus projetos. Em cima você vê o uso do processador, da placa de vídeo e da memória.", como: ["Toque na faixa do topo para ver detalhes e liberar memória.", "F11 liga e desliga a tela cheia."] },
  { icone: "estudio", titulo: "Estúdio e Cenas", texto: "Deixe a tela do seu jeito e troque de ambiente com um toque.", como: ["Abra o menu no alto e toque em Estúdio para trocar a cor e o papel de parede.", "Puxe o canto de uma janela para mudar o tamanho.", "Na mesa, escolha a cena: Tudo, Programar, Testar ou Foco.", "No Pixo há uma lista de atalhos do terminal."] },
  { icone: "foguete", titulo: "Fase de testes", texto: "O DeepNux está no começo. Estão a caminho: atualizador de drivers, Vetorial Office e a versão em ISO para instalar como sistema.", como: ["Conte o que achou em Ajustes › Enviar feedback ou reportar um erro."] },
];

export const TOUR: PassoDoTour[] = NO_LINUX ? TOUR_LINUX : TOUR_WINDOWS;

const TERMOS_WINDOWS: { titulo: string; texto: string }[] = [
  { titulo: "1. O que é o DeepNux", texto: "O DeepNux é um conjunto de ferramentas para desenvolvedores da Vetorial Tech: laboratórios isolados para testar programas e um painel de acompanhamento de projetos. Nesta fase ele está em testes (beta): pode ter erros, mudar e ficar fora do ar sem aviso." },
  { titulo: "2. Laboratórios", texto: "Os laboratórios usam o WSL2 do Windows. Eles nascem sem acesso aos arquivos e programas do Windows, mas continuam sendo ambientes de teste, não uma garantia de segurança total: não rode ali código que você não pode arriscar, e mantenha o Windows e o WSL atualizados. Descartar um laboratório apaga tudo o que está dentro dele, sem volta." },
  { titulo: "3. Sua conta e o GitHub", texto: "Você entra no DeepNux com o seu Vetorial ID (e-mail e senha, enviados só ao servidor da Vetorial Tech para conferir a conta). A lista dos seus projetos e builds é lida no GitHub pelo servidor da Vetorial Tech, que entrega ao DeepNux só esses dados, nunca o token dele. O DeepNux não guarda token nem senha do GitHub. Para levar os projetos a um laboratório, você cola um token seu: ele vai direto para o laboratório, é usado só naquela vez para falar com o GitHub e nunca é enviado aos servidores da Vetorial." },
  { titulo: "4. Emulador de Android", texto: "O emulador baixa, direto das fontes oficiais, um Java (Microsoft) e as ferramentas do Android (Google), que têm as próprias licenças; você aceita a licença do Android SDK antes do download. Tudo fica na sua pasta de usuário, e os apps instalados no celular virtual vêm das versões publicadas pela Vetorial Tech, conferidas antes de instalar. O emulador usa bastante memória, processador e disco (uns 10 GB)." },
  { titulo: "5. Uso responsável", texto: "Você é responsável pelo que executa nos seus laboratórios. É proibido usar o DeepNux para atacar sistemas de terceiros, espalhar código malicioso ou qualquer atividade ilegal." },
  { titulo: "6. Privacidade", texto: "O DeepNux não envia o conteúdo dos seus laboratórios nem dos seus repositórios para a Vetorial Tech. Pelo nosso servidor passam o feedback que você escolher enviar, a verificação de novas versões e a lista dos seus projetos e builds do GitHub (nomes, datas e resultado)." },
  { titulo: "7. Garantias", texto: "O DeepNux é oferecido como está, sem garantia de funcionamento contínuo. A Vetorial Tech não se responsabiliza por perdas de dados em laboratórios descartados nem por problemas causados por programas testados dentro deles." },
  { titulo: "8. Mudanças", texto: "Estes termos podem mudar. Quando mudarem, o DeepNux pede que você aceite de novo antes de continuar." },
];

// no Linux não há laboratório: as cláusulas 1 a 7 mudam
const TROCAS_LINUX: Record<number, { titulo: string; texto: string }> = {
  0: { titulo: "1. O que é o DeepNux", texto: "O DeepNux é um conjunto de ferramentas para desenvolvedores da Vetorial Tech: terminal, Claude e um painel de acompanhamento de projetos. Nesta fase ele está em testes (beta): pode ter erros, mudar e ficar fora do ar sem aviso." },
  1: { titulo: "2. Terminal sem isolamento", texto: "No Linux o terminal do DeepNux é o do seu computador, com o seu usuário. Tudo o que você ou o Claude rodarem ali pode ler, alterar e apagar os seus arquivos. Baixar, atualizar e enviar projetos usa o git deste computador, e enviar ao ramo principal pode publicar uma versão nova. Não há laboratório isolado: leia cada pedido de permissão e tenha cópia do que é importante." },
  2: { titulo: "3. Sua conta e o GitHub", texto: "Você entra no DeepNux com o seu Vetorial ID (e-mail e senha, enviados só ao servidor da Vetorial Tech para conferir a conta). A lista dos seus projetos e builds é lida no GitHub pelo servidor da Vetorial Tech, que entrega ao DeepNux só esses dados, nunca o token dele. O DeepNux não guarda token nem senha do GitHub. Para baixar projeto privado e enviar mudanças, você liga o git deste computador à sua conta pelo programa oficial do GitHub (gh), que é instalado se você confirmar no Terminal; a licença fica guardada por ele, neste computador." },
  3: { titulo: "4. Programas de terceiros", texto: "O Claude Code é da Anthropic, tem os próprios termos e só é instalado se você pedir e confirmar no terminal. O que você escreve no Claude ao vivo e os arquivos que ele lê vão para a Anthropic, pela sua conta. Plugins e o tradutor local (Argos/CTranslate2) são de terceiros e só são instalados se você pedir. O emulador de Android baixa, direto das fontes oficiais, um Java (Microsoft) e as ferramentas do Android (Google), que têm as próprias licenças; você aceita a licença do Android SDK antes do download. Tudo fica na sua pasta de usuário (~/.local/share/deepnux/android) e usa a virtualização do processador (/dev/kvm)." },
  4: { titulo: "5. Uso responsável", texto: "Você é responsável pelo que executa no seu computador. É proibido usar o DeepNux para atacar sistemas de terceiros, espalhar código malicioso ou qualquer atividade ilegal." },
  5: { titulo: "6. Privacidade", texto: "O DeepNux não envia o conteúdo dos seus arquivos nem dos seus repositórios para a Vetorial Tech. Pelo nosso servidor passam o feedback que você escolher enviar, a verificação de novas versões, a lista dos seus projetos e builds do GitHub (nomes, datas e resultado) e o que você mandar para a Caixa de entrada (guardado até este computador baixar, no máximo 7 dias)." },
  6: { titulo: "7. Garantias", texto: "O DeepNux é oferecido como está, sem garantia de funcionamento contínuo. A Vetorial Tech não se responsabiliza por perdas de dados causadas por comandos executados no seu computador." },
};
export const TERMOS = NO_LINUX ? TERMOS_WINDOWS.map((t, i) => TROCAS_LINUX[i] ?? t) : TERMOS_WINDOWS;

// guarda e registro do guia vêm do vetorial-kit; as chaves continuam as mesmas, para ninguém ver a apresentação de novo
const guia = registroDoGuia(CHAVE_TOUR, 1);
export const termosAceitos = (): boolean => guardaLocal.ler(CHAVE_TERMOS) === String(VERSAO_DOS_TERMOS);
export const aceitarTermos = (): void => guardaLocal.gravar(CHAVE_TERMOS, String(VERSAO_DOS_TERMOS));
export const tourVisto = (): boolean => !guia.precisaMostrar();
export const marcarTourVisto = (): void => guia.concluir();
/** Precisa mostrar a apresentação (tour + permissões + termos) antes de usar? */
export const precisaApresentar = (): boolean => !termosAceitos() || !tourVisto();
