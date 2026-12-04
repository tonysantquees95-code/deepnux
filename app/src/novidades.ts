// "O que há de novo": a tela que aparece depois de uma atualização.
// REGRA: toda mudança que altere o que o app faz ou como se usa (função nova, melhoria de fluxo, correção) ganha uma linha AQUI,
// com id = o maior id + 1. A tela mostra só o que a pessoa ainda não viu, então não depende do número da versão.
export type TipoNovidade = "novo" | "melhoria" | "correcao";
export interface Novidade { id: number; data: string; tipo: TipoNovidade; titulo: string; texto: string }

export const NOVIDADES: Novidade[] = [
  { id: 1, data: "2026-11-23", tipo: "novo", titulo: "DeepNux chegou", texto: "A primeira versão tem Laboratório (Linux isolado e descartável para testar programas) e Painel Dev (seus repositórios e builds do GitHub)." },
  { id: 2, data: "2026-11-23", tipo: "novo", titulo: "Emulador de Android", texto: "Nova aba Android: o DeepNux prepara o emulador oficial, cria um celular virtual e instala os apps da suíte direto das versões do GitHub, para você testar sem instalar no telefone." },
  { id: 3, data: "2026-11-23", tipo: "novo", titulo: "Entrar com o Vetorial ID", texto: "O DeepNux agora abre pedindo o seu Vetorial ID, o mesmo dos outros apps da Vetorial Tech. Na conta de administração, o Painel Dev já abre conectado ao GitHub, sem você colar nenhum token. Em Ajustes você vê a conta e pode sair." },
  { id: 4, data: "2026-11-23", tipo: "melhoria", titulo: "Logo novo", texto: "O DeepNux ganhou um logo só dele: um laboratório em forma de hexágono com um Y de ramificação dentro. Ele não se parece mais com o de nenhum outro app da suíte." },
  { id: 5, data: "2026-11-23", tipo: "melhoria", titulo: "Painel Dev só com as versões", texto: "Agora o Painel Dev mostra só os seus apps. Escolha um e veja a última versão e a anterior, com botão para baixar e, nos apps de Android, para testar direto no celular virtual." },
  { id: 6, data: "2026-11-23", tipo: "correcao", titulo: "Celular virtual abre a janela", texto: "O celular virtual do Android agora liga com a tela de vídeo por software, para a janela aparecer em qualquer computador. Se ele fechar sozinho, o DeepNux mostra o motivo em vez de ficar esperando." },
  { id: 7, data: "2026-11-23", tipo: "novo", titulo: "Documentos dentro do DeepNux", texto: "Nova área Documentos: o Vindexial abre numa janela do DeepNux para juntar, dividir, converter e editar PDF e arquivos de escritório. Os arquivos ficam no seu computador." },
  { id: 8, data: "2026-11-23", tipo: "novo", titulo: "Claude dentro do laboratório", texto: "Em Laboratório, o botão Instalar Claude prepara o Claude no seu Linux isolado. Depois é só abrir o terminal, digitar claude e entrar com a sua conta para programar de lá." },
  { id: 9, data: "2026-11-23", tipo: "novo", titulo: "Importar projetos", texto: "Em Laboratório, o botão Importar projetos traz todos os seus repositórios do GitHub para dentro do Linux e prepara um resumo de cada um. No Claude, digite /projetos para ele saber onde cada projeto parou." },
  { id: 10, data: "2026-11-23", tipo: "novo", titulo: "Laboratório principal", texto: "Em Laboratório, o botão Criar laboratório principal monta o seu lugar de trabalho: um Linux com os projetos do GitHub já importados e o Claude instalado. Ele avisa antes de ser descartado." },
  { id: 11, data: "2026-11-23", tipo: "correcao", titulo: "Painel Dev não abre mais APK no navegador", texto: "Arquivos APK (de celular) não têm mais o botão Baixar, que abria o navegador e o Windows não sabia o que fazer. Nos apps de Android use Testar no celular virtual." },
  { id: 12, data: "2026-11-23", tipo: "novo", titulo: "Testar a Valeny AI no celular virtual", texto: "A Valeny AI agora aparece na aba Android e no Painel Dev. O DeepNux baixa o APK dela com a sua conta do GitHub e instala no celular virtual para você testar." },
  { id: 13, data: "2026-11-24", tipo: "correcao", titulo: "Atualizar o DeepNux por dentro", texto: "Agora a atualização é feita dentro do próprio DeepNux: toque em Baixar atualização, acompanhe a barra e toque em Instalar. Antes o botão não abria nada." },
  { id: 14, data: "2026-11-24", tipo: "melhoria", titulo: "Instalar Claude bem mais rápido", texto: "O botão Instalar Claude do laboratório agora usa o instalador oficial e termina em poucos minutos, em vez de baixar centenas de pacotes." },
  { id: 15, data: "2026-11-24", tipo: "novo", titulo: "Novo visual de sistema", texto: "O DeepNux agora parece um sistema: barra no topo com hora e seu usuário, dock de apps ao lado e janelas que você arrasta, minimiza e maximiza (o app do dock aberto fica marcado). Em tela pequena cada app ocupa a tela toda. O ícone do app também é o logo novo." },
  { id: 16, data: "2026-11-24", tipo: "melhoria", titulo: "Celular virtual liga mais rápido", texto: "O celular virtual agora guarda o estado ao fechar: só a primeira vez demora; nas próximas ele volta em segundos. A tela avisa quanto tempo a primeira vez leva." },
  { id: 17, data: "2026-11-24", tipo: "novo", titulo: "Mesa de trabalho", texto: "Ao abrir o DeepNux você vê a mesa de trabalho com atalhos para todos os apps. Toque num atalho para abrir a janela; toque no app do dock que está na frente para minimizar e voltar à mesa." },
  { id: 18, data: "2026-11-24", tipo: "novo", titulo: "Terminal dentro do DeepNux", texto: "Novo app Terminal: escolha o laboratório, toque em Conectar e use o Linux numa janela do DeepNux, com o visual do app. Tem botão para abrir o Claude direto. Ele não enxerga os arquivos do Windows." },
  { id: 19, data: "2026-11-24", tipo: "melhoria", titulo: "Você vê a importação andando", texto: "Ao importar os projetos para o laboratório, a janela agora mostra uma barra de andamento (projeto 3 de 12) e o registro do que está sendo baixado, em vez de ficar parada." },
  { id: 20, data: "2026-11-25", tipo: "novo", titulo: "Visual novo, parecido com o Linux", texto: "Barra lateral mais fina só com ícones, Ajustes lá embaixo e um botão de aplicativos. Em tela cheia a barra do Windows some (F11 ou o botão no topo volta ao normal)." },
  { id: 21, data: "2026-11-25", tipo: "novo", titulo: "Uso do computador no topo", texto: "Faixa com processador, placa de vídeo e memória, em verde, amarelo ou vermelho. Toque nela para ver detalhes e use o botão Liberar para soltar memória." },
  { id: 22, data: "2026-11-25", tipo: "novo", titulo: "Arquivos, Vindexial e Vixial Pro", texto: "Novo app Arquivos: mostra os projetos importados e abre a pasta no Windows. Vindexial e Vixial Pro agora têm atalho aqui dentro: abrem numa janela própria, ao lado do DeepNux." },
  { id: 23, data: "2026-11-25", tipo: "melhoria", titulo: "Andamento claro na importação e no Android", texto: "Agora aparecem a etapa, o tempo decorrido e um aviso quando passa muito tempo sem novidade. Dá para cancelar a importação. No Android mostra quanto já foi baixado." },
  { id: 24, data: "2026-11-25", tipo: "novo", titulo: "LDPlayer, o emulador leve", texto: "Na aba Android agora dá para escolher o LDPlayer, um emulador feito para computador fraco. O DeepNux cria um celular virtual leve, liga e instala os apps. Você só precisa instalar o LDPlayer uma vez (o botão leva ao site oficial)." },
  { id: 25, data: "2026-11-25", tipo: "melhoria", titulo: "Testar já liga o celular sozinho", texto: "Ao tocar em Testar (no Painel Dev ou na aba Android) com o emulador fechado, o DeepNux liga o celular virtual, instala o app e abre, sem pedir para voltar e ligar antes." },
  { id: 26, data: "2026-11-25", tipo: "melhoria", titulo: "Painel Dev mais completo", texto: "Agora mostra todos os apps de uma vez: situação do build (verde, amarelo ou vermelho), última versão, os últimos builds e a atividade recente. Builds quebrados aparecem em destaque no topo." },
  { id: 27, data: "2026-11-26", tipo: "correcao", titulo: "DeepNux acha o Vixial já instalado", texto: "Se o Vixial ou o Vindexial já estavam instalados, o DeepNux agora os encontra mesmo em outra pasta e abre direto. O botão “Já instalei, conferir de novo” agora mostra que está procurando e diz o que achou." },
  { id: 28, data: "2026-12-02", tipo: "novo", titulo: "Ilha do Pixo", texto: "No alto da tela o Pixo mostra se algum build falhou. Toque nele para mandar um pedido ao Claude ou um comando ao terminal do laboratório." },
  { id: 29, data: "2026-12-02", tipo: "novo", titulo: "DeepNux no Linux", texto: "O DeepNux agora pode ser instalado no Linux. Lá o terminal é o do próprio computador, sem laboratório." },
  { id: 30, data: "2026-12-02", tipo: "melhoria", titulo: "Agora é DeepNux, de cara nova", texto: "Novo nome, ícone e banner. A ilha do Pixo ficou no centro do alto, os apps numa barra embaixo e os ajustes no menu do canto." },
  { id: 31, data: "2026-12-02", tipo: "melhoria", titulo: "Janelas no formato do Linux Mint", texto: "O nome da janela fica no centro e os botões de minimizar, maximizar e fechar ficam à direita." },
  { id: 32, data: "2026-12-02", tipo: "novo", titulo: "Atualizar pelo Pixo no Linux", texto: "Toque no Pixo e em Atualizar o DeepNux: ele baixa a última versão e instala pelo terminal. O ícone ficou sem fundo e maior." },
  { id: 33, data: "2026-12-02", tipo: "novo", titulo: "Estúdio e Cenas", texto: "No menu: escolha cores, modo claro, papel de parede, cantos, a barra de baixo e o Pixo. As cenas Programar, Testar e Foco trocam os apps e as cores com um toque." },
  { id: 34, data: "2026-12-02", tipo: "novo", titulo: "Atalhos do terminal no Pixo", texto: "Toque no Pixo e em Atalhos do terminal. Cada atalho abre uma explicação." },
  { id: 35, data: "2026-12-02", tipo: "correcao", titulo: "Legenda certa no menu do Linux", texto: "No menu de aplicativos, o DeepNux agora aparece com a descrição certa, sem o nome antigo." },
  { id: 36, data: "2026-12-02", tipo: "correcao", titulo: "Vindexial volta a aparecer", texto: "O Painel Dev e a aba Android voltam a achar a versão do Vindexial e o arquivo do Vixial, e o aviso de leitura incompleta deixa de aparecer por causa disso." },
  { id: 37, data: "2026-12-04", tipo: "novo", titulo: "Claude ao vivo", texto: "No Linux, converse com o Claude Code dentro do DeepNux: os Pixos mostram o trabalho, você testa a prévia ao lado e o commit só sai com o seu ok. O botão Instalar tradutor traduz as respostas em inglês no próprio computador, sem gastar tokens." },
  { id: 38, data: "2026-12-04", tipo: "correcao", titulo: "Pendências em dia e texto formatado", texto: "No Claude ao vivo, o DeepNux atualiza o Second Mind antes de cada pedido e avisa se não conseguir. Negrito, listas e código aparecem formatados, sem asteriscos soltos." },
  { id: 39, data: "2026-12-09", tipo: "correcao", titulo: "Nomes novos no Painel Dev", texto: "O Painel Dev do DeepNux agora usa os nomes atuais dos apps (Mayvis AI, Vlop Clean, RoyalHub). Saíram da lista os apps que não são mais usados e entraram o Brazzuca e o Aetheris." },
  { id: 40, data: "2026-12-09", tipo: "novo", titulo: "Emulador de Android no Linux", texto: "Agora o DeepNux no Linux também testa apps Android num celular virtual: aba Android, Preparar emulador (uma vez), criar o celular e Instalar e abrir. O celular virtual vem leve, com 2 GB de memória e 2 núcleos, para computador mais fraco. Se faltar liberar a virtualização, a tela mostra o comando." },
  { id: 41, data: "2026-12-09", tipo: "novo", titulo: "Caixa de entrada", texto: "No Linux, o que você mandar do celular aparece numa janela: toque em Abrir ou em Copiar texto. Fica em Downloads/DeepNux e sai do servidor depois de baixado ou em 7 dias." },
];

export const ROTULO: Record<TipoNovidade, string> = { novo: "Novo", melhoria: "Melhorou", correcao: "Corrigido" };
export const ultimoId = (lista: Novidade[] = NOVIDADES): number => lista.reduce((m, n) => Math.max(m, n.id), 0);
/** O que a pessoa ainda não viu, da mais nova para a mais antiga. */
export const novasDesde = (visto: number, lista: Novidade[] = NOVIDADES): Novidade[] => lista.filter((n) => n.id > visto).sort((a, b) => b.id - a.id);

const CHAVE = "vynx.novidades.vistas";
/** null = nunca guardou (primeira instalação: a apresentação já explica tudo, então não mostra o histórico). */
export function lerVisto(): number | null {
  try { const v = localStorage.getItem(CHAVE); if (v === null) return null; const n = Number(v); return Number.isInteger(n) && n >= 0 ? n : null; } catch { return null; }
}
export function marcarVisto(id: number = ultimoId()): void {
  try { localStorage.setItem(CHAVE, String(id)); } catch { /* sem armazenamento: mostra de novo na próxima vez */ }
}
