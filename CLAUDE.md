# DeepNux (Windows e Linux) — notas para quem mexe no código

- Espaço seguro para desenvolvedores: **Laboratório** (Linux isolado e descartável em cima do WSL2), **Painel Dev** (GitHub pela API, com o token da própria pessoa) e Ajustes. Fase 1 = só o app de Windows; depois CLI `vynx`, integrações com Vindex/Velox e, bem depois, uma ISO.
- Stack: Tauri 2 + Vite + React 19 + Tailwind 4 (a mesma do Voxix/Vindex). Interface em `app/src/`, parte nativa em `desktop/src-tauri/src/main.rs`.

## Regra de ouro: toda mudança de função vai para a tela "O que há de novo"
- Qualquer melhoria que mude o que o app faz ou como se usa ganha uma linha em `app/src/novidades.ts`.
- `id` = o maior id existente + 1; `tipo` = `novo`, `melhoria` ou `correcao`; `titulo` curto; `texto` em português simples, dizendo o que mudou para a pessoa.
- A tela aparece sozinha depois da atualização e mostra só o que a pessoa ainda não viu. Na primeira instalação ela não aparece: quem explica é a apresentação.
- O teste `app/teste/novidades.test.mjs` confere ids, tipos e textos.

## Apresentação da primeira abertura
- Tour → permissões explicadas → termos, em `app/src/telas/Apresentacao.tsx`; conteúdo em `app/src/apresentacao.ts`.
- Função nova: acrescente um passo em `TOUR`. Permissão nova: explique o porquê ANTES de pedir. Mudou o texto dos termos: suba `VERSAO_DOS_TERMOS`. Também ficam em Ajustes › Sobre.

## Laboratório (WSL2)
- Cada laboratório é uma distribuição `vynx-lab-<nome>` criada por `wsl --export` da base + `wsl --import`, com `/etc/wsl.conf` isolado (sem `automount`, sem `interop`, sem PATH do Windows). Descartar = `wsl --unregister`. O app só mexe nas distribuições com esse prefixo.
- Comandos nativos (`estado_wsl`, `criar_laboratorio`, `descartar_laboratorio`, `abrir_terminal`, `abrir_link`): sempre `wsl.exe` com argumentos separados (nunca shell) e nomes validados (`nome_valido`/`base_valida`, espelhados em `laboratorio.ts`). Mudou a interface? Ajuste `app/src/ponte.ts` (incluindo o modo de demonstração).
- No navegador e no teste visual vale a demonstração (WSL simulado em `localStorage "vynx.demo.wsl"`).

## Emulador de Android (aba Android)
- Nativo em `desktop/src-tauri/src/android.rs`; interface em `app/src/telas/Android.tsx`; lógica pura em `app/src/android.ts` (testada em `app/teste/android.test.mjs`; o Rust tem os próprios testes e roda na publicação).
- Tudo fica em `%LOCALAPPDATA%\VynxOS\android` (JDK da Microsoft, ferramentas e emulador do Android, AVDs em `avd/`). Só usa `curl.exe` e `tar.exe` do Windows, sempre com argumentos separados. A licença do Android SDK só é aceita pela pessoa (caixa na tela) antes do download. Termos e permissões falam disso (`VERSAO_DOS_TERMOS` = 2).
- Tarefas longas (preparar, instalar APK) rodam numa thread e a tela acompanha por `android_progresso`. Só uma tarefa por vez.
- APK: só de release da conta (`url_apk_valida`), pacote só `tech.vetorial.*`. App novo na suíte: acrescente em `APPS_ANDROID` (`android.ts`) com repositório, nome do APK e `appId`. Imagem do sistema: `IMAGEM` (Android 35, x86_64). Celulares: `vynx-celular|pequeno|tablet`.
- Demonstração (navegador e teste visual): `localStorage "vynx.demo.android"` = `{preparado, celulares, ligado, pronto}`. Mudou a interface do plugin? Ajuste `ponte.ts`.
- Só dá para testar de verdade no Windows com virtualização ligada (WHPX/Hyper-V).
- Linux: mesmo `android.rs`, com `cfg`: dados em `~/.local/share/deepnux/android` (JDK `.tar.gz` e `commandlinetools-linux`; `curl`, `tar` e `unzip` do sistema, com `python3 -m zipfile` de reserva; `liberar_execucao` dá permissão aos scripts). O celular virtual nasce leve (`config_leve`: 2 GB e 2 núcleos). O estado traz `kvm_acesso` (consegue abrir `/dev/kvm`?); se `false`, a tela mostra `COMANDO_KVM` (grupo `kvm`). A aba Android no Linux mostra só o emulador do Google (`motorParaTestar`); `ldplayer.rs` é só do Windows. Só dá para testar de verdade no Linux com `/dev/kvm` liberado.

## LDPlayer e "Testar no Android"
- `desktop/src-tauri/src/ldplayer.rs`: acha o `ldconsole.exe` (C:\LDPlayer\LDPlayer9 etc.), cria a instância "Vynx" (2 núcleos, 2 GB, 540x960; nunca mexe nas outras), liga e espera o Android (`list2`), `installapp` e `runapp`. O Vynx NÃO instala o LDPlayer (terceiro, licença própria): a tela leva ao site. Andamento pelo mesmo `android_progresso`. Lógica pura testada (`ler_lista`, `candidatos`).
- `app/src/testar.ts` (`testarNoAndroid`) é o caminho único de "Testar": escolhe o motor (`escolherMotor` em `android.ts`; preferência `vynx.android.motor`, padrão LDPlayer) e liga sozinho se estiver fechado. Aba Android: `AndroidLd` e `AndroidOficial`. Demo: `localStorage "vynx.demo.ld"`. Só dá para testar de verdade no Windows com o LDPlayer instalado.
- Painel Dev (`telas/PainelDev.tsx`, lógica em `painel.ts`): resumo de todos os apps (releases + `actions/runs`), indicadores, builds quebrados e atividade. O teste visual simula o GitHub por padrão de endereço (`respostasPorPadrao`).

## Casca do sistema (barra de cima, barra de apps, menu e janelas)
- `app/src/telas/Casca.tsx`: no alto, logo + ☰ ("Abrir menu"), ilha do Pixo no centro e estado à direita (a Faixa de uso vai para uma segunda linha abaixo de 1200 px no Linux e 1400 px no Windows); embaixo, a barra centralizada (`nav` "Seções": Aplicativos, Buscar e um botão por app; abaixo de 900 px ocupa a largura toda e rola). `telas/Menu.tsx` é o menu da suíte (Configurações, Personalização, Outras ferramentas): configuração nova entra lá, não na barra. Lógica das janelas em `janelas.ts` (testada em `teste/janelas.test.mjs`). As janelas continuam montadas ao minimizar.
- A mesa É o Início (`telas/Inicio.tsx`): última conversa, projetos, builds e o que chegou do celular. O id `inicio` não abre janela: minimiza todas. O id `muse` também não: abre https://muse.ai no navegador. Nenhuma janela abre sozinha. Tocar no app da frente na barra minimiza. Puxar o canto muda o tamanho (`redimensionar`), guardado em `vynx.janelas`.
- Papéis de parede em vetor: `telas/PapelDeParede.tsx`. Cada janela carrega só quando abre (`lazy` em `App.tsx`): o computador do Toni é fraco, não junte tudo de novo.
- Modo leve (menu): classe `leve` desliga desfoque e animações; guardado em `vynx.leve`.
- Nome visível: DeepNux. Identificadores continuam `vynx` (chaves do localStorage, `vynx-lab-`, `tech.vetorial.vynx`, instalador `VynxSetup.exe`): não renomeie, quebraria a atualização.
- App novo: acrescente o id em `IdApp` e `TAMANHO` (`janelas.ts`), o ícone em `icones.tsx` (traço fino 1.8), a linha em `APPS` (`Casca.tsx`) e o `renderizar` em `App.tsx`. Cenários `casca-*` no teste visual. A cor do app vai em `COR_DO_APP`. Logo: um desenho só, `src/marca/deepnux.svg`; `desktop/app-icon.png` (1024 px) sai dele. O banner é `Marca` (`logo.tsx`), em texto. Mudou o logo: atualize a identidade visual no vetorial-cerebro no mesmo dia.

## Estúdio, Cenas e modo claro
- Escolhas em `app/src/aparencia.ts` (puro, testado em `teste/aparencia.test.mjs`) e `estiloAtual.ts` (guarda em `vynx.aparencia`, aplica variáveis CSS no `:root` e as classes `claro`/`leve`). Tela: `telas/Estudio.tsx`, aberta pelo menu ou pela barra. Cena troca cores e apps da barra; Foco deixa só conversa e projetos na mesa. App novo que deva chegar à barra de quem já usa: some em `NOVOS` e suba `versao`.
- Cor nova na tela: use as variáveis do tema (`texto`, `painel`, `borda`…), nunca `white`/`black` fixos, senão quebra o modo claro.
- Janelas: barra no formato do Linux Mint (título no centro; minimizar, maximizar, fechar à direita).
- Atalhos do Pixo: `app/src/atalhos.ts`.

## Terminal embutido
- `desktop/src-tauri/src/terminal.rs` (`terminal_abrir/escrever/tamanho/fechar`): `wsl.exe -d vynx-lab-<nome> -u root -- script -qf /dev/null` (pty dentro do laboratório, argumentos sem espaço, nunca shell do Windows); a saída chega por eventos `terminal-saida`/`terminal-fim` e a tela é o xterm.js em `telas/Terminal.tsx`. Uma sessão por aba (até 8), com número que nunca se repete. No Linux, mudar o tamanho da janela roda `stty -F /dev/pts/N` por fora, sem escrever no terminal; no Windows vale o tamanho da abertura. Outra tela que precisa do terminal usa `mandarAoTerminal(linha, { titulo })` (`pixoBus.ts`), que abre aba própria. Demo em `ponte.ts` (`terminalOuvir`). Só dá para testar de verdade no Windows.

## Claude ao vivo (só Linux)
- Tela `telas/ClaudeAoVivo.tsx`, lógica pura em `claude.ts` (testada em `teste/claude.test.mjs`), parte nativa em `desktop/src-tauri/src/claude.rs`: roda o `claude` com `stream-json`, sem shell, recusa root e só aceita modo/modelo/projeto conhecidos. Projetos = pastas com git em `~/vetorial`.
- Nunca use `--dangerously-skip-permissions`. O gancho PreToolUse responde "ask" para `git commit/push` e `gh release/merge`, mesmo com o Bash liberado nas configurações. É uma trava por texto do comando, não uma caixa de areia.
- Prévia: `npm run dev` (ou `http.server`) do projeto na porta 4321 (está no CSP `frame-src`). Tradução: `traduzir.py` (CTranslate2 + modelo Argos) em `~/.local/share/deepnux/tradutor`, instalada pelo Terminal.
- Demonstração: `claudeDemo.ts`; cenários `claude-*` no teste visual.

## Caixa de entrada (só Linux)
- Tela `telas/Entrada.tsx`, lógica em `entrada.ts`, gravação em `desktop/src-tauri/src/entrada.rs` (Downloads/DeepNux; nunca sobrescreve; só abre sozinho os tipos da lista `ABRE`; não acrescente tipo que executa). Servidor: `vetorial-servidor` `servidor/src/entrada/` (só administrador, 25 MB, 100 MB, 7 dias). O Pixo olha a caixa a cada 60 s. Demo: `localStorage "vynx.demo.entrada"`.

## Entrada (Vetorial ID)
- O app abre na tela `telas/Entrar.tsx` (e-mail e senha do Vetorial ID, `app: "vynx"`); sessão em `localStorage "vynx.sessao"` (`conta.ts`). O servidor NÃO entrega token do GitHub (desde 2026-12-14 `GET /id/github` responde 410, até para o administrador): o Painel Dev conecta com um token de leitura da própria pessoa. Sair (Ajustes › Conta) apaga sessão e token. Teste visual: cenário `entrar` (modo `sem-conta`).

## Claude dentro do laboratório
- Laboratório › "Instalar Claude" (`instalar_claude`, texto fixo `INSTALAR_CLAUDE` em `main.rs`, sem caracteres especiais do cmd) abre um terminal que instala o Claude Code como root no laboratório pelo instalador oficial (`claude.ai/install.sh`, sem Node/npm: `apt install npm` puxava 200+ pacotes e levava minutos) e liga `/usr/local/bin/claude`. "Importar projetos" (`importar_projetos`, script `importar.sh`) clona os repositórios da conta em `/root/projetos` usando o token do Painel Dev (vai pela entrada padrão, não fica no `.git`) e gera `PROJETOS.md`, `CLAUDE.md` e o comando `/projetos`. O andamento da importação aparece na janela Laboratório (o script imprime `[n/total] projeto`; o Rust manda cada linha pelo evento `importar-linha`; `andamentoDaLinha` em `laboratorio.ts` lê o número). Aba Documentos = página `/pdf/` do servidor numa janela (`telas/Documentos.tsx`). Só dá para testar de verdade no Windows.

## Faixa de uso, tela cheia, Arquivos e apps da suíte
- Faixa no topo (`telas/Faixa.tsx`, lógica pura em `metricas.ts`): CPU/RAM vêm de kernel32 e a GPU de um `typeperf` ligado (`desktop/src-tauri/src/metricas.rs`); `liberar_ram` encolhe o próprio Vynx e, só se a pessoa marcar, encerra labs `vynx-lab-*` ligados. Nunca mexe em programas de fora.
- Faixa no Linux: fica no canto de cima à direita, logo abaixo da data (`Casca.tsx`, versão `miudo`; abaixo de 640 px vai para uma linha própria sob a barra), sem botão Liberar. CPU de `/proc/stat`, RAM de `/proc/meminfo` (usada = total − disponível), GPU de `gpu_busy_percent` (AMD) ou `nvidia-smi -l 2` (NVIDIA); placa Intel não informa e mostra "—". Funções puras com teste em `metricas.rs`.
- Tela cheia (`tela_cheia` no `main.rs`, F11 e botão no topo): abre assim na primeira vez, a escolha fica em `vynx.telacheia`.
- Arquivos (`telas/Arquivos.tsx`): `projetos_listar` (`ls /root/projetos` no lab) e `pasta_abrir` (Explorador em `\\wsl.localhost\...`). Vindex e Velox Pro (`telas/Externo.tsx`): `externo_instalado/abrir` só aceitam esses dois, em `%LOCALAPPDATA%\Programs\`. Abrem como janelas do Windows, não embutidos.
- Andamento (`andamento.ts` + `telas/Andamento.tsx`): tempo, etapa, aviso "sem novidade há X" e Cancelar; as linhas "… vivo" do `importar.sh` são sinal de vida, não progresso. Só dá para testar de verdade no Windows.

## Projetos, builds e Meus apps: a fonte é o servidor do Painel Dev
- `nuvem.ts` lê uma vez só para todas as telas: `/id/forge/repos`, `/id/forge/atencao` (com a sessão do Vetorial ID; conta de administrador) e a Caixa de entrada. O token do GitHub do servidor NUNCA vem para cá: `forge.ts` só deixa passar os campos da tela e `teste/forge.test.mjs` confere isso. Demo: `localStorage "vynx.demo.nuvem"`.
- Cópias em `~/vetorial` (só Linux): `desktop/src-tauri/src/projetos.rs` (`git` com argumentos separados; `pull --ff-only`; download em pasta provisória) e `copias.ts`. Enviar sempre passa pela tela de conferir (arquivos, ramo e recado) e recusa arquivo com cara de senha. O token que a pessoa colou, se houver, só lê, vai pelo ambiente do git e não fica no `.git`. Demo: `"vynx.demo.copias"`.
- Meus apps (só Linux): `meusapps.ts` + `apps.rs` (a lista de pacotes é a mesma nos dois; há teste). Versão e instalador: `/atualizacao?app=<id>`; o 15 Browser usa a release pública, porque o servidor ainda não tem `velox-linux`. Token Fácil fica de fora até o pacote .deb dele poder ser instalado (nome com acento).
- Outra tela abre o Claude com `pedirAoClaude` (`claudeBus.ts`): escolhe conversa ou projeto, ou deixa um texto pronto; nunca envia sozinha.

## Ilha do Pixo
- Usa os builds de `nuvem.ts`. `situacao` (`ilha.ts`) só diz "Tudo certo" com leitura boa: se a última falhou, avisa o motivo.

## Painel Dev
- Aba Builds e testes: token do GitHub (opcional) só em `localStorage` (`vynx.github.token`), colado pela pessoa; nunca é enviado ao servidor nem recebido dele. Se o GitHub recusar o token (401) em todos os apps, o Painel Dev apaga e volta para a tela de conectar. Lógica pura e testada em `github.ts`.

## Teste visual das telas
- `app/teste-visual/telas.mjs` + `config.mjs`: `npm run build && npm run test:visual` abre o app em 9 tamanhos e confere se cada tela e janela cabe, não estoura para o lado e todo botão dá para alcançar. Tela ou janela nova: acrescente um cenário em `config.mjs`.

## Feedback, publicação e atualização
- Ajustes › Sobre tem "Enviar feedback ou reportar um erro" (`telas/FeedbackDoApp.tsx`, página `/feedback?app=vynx`). O CSP do `tauri.conf.json` precisa de `frame-src` do servidor.
- `.github/workflows/app.yml`: verifica, testa o Rust, gera o instalador NSIS e publica a release `1.N` com `VynxSetup.exe`. Atualização por dentro (verificar → barra de download → Instalar) via `/atualizacao?app=vynx-windows`.
- Servidor (`vetorial-servidor`): o app precisa estar em `feedback/dados.js` (`APPS`), no mapa de atualização e no Painel Dev; o Vindex enxerga todos os apps.
- Atualização por dentro (Windows): `atualizar.rs` baixa `VynxSetup.exe` com `curl.exe` (progresso por `atualizar_progresso`), confere tamanho e SHA-256 do servidor e `atualizar_instalar` abre o instalador e fecha o app. A URL só vale se for `github.com/tonysantquees95-code/<deepnux|vynx>/releases/download/.../VynxSetup.exe` (nome novo e antigo na transição), com SHA-256 obrigatório e reconferido em `atualizar_instalar`, em pasta temporária imprevisível. NÃO use `abrir_link` para baixar: ele recusa `&` na URL. Interface em `telas/Ajustes.tsx` (Baixar atualização → barra → Instalar); demo em `ponte.ts`.
- Repositório público: nunca coloque chave, token ou senha no código.

## Teste de segurança (igual em todos os apps da suíte)
- `app/teste/seguranca.test.mjs` roda junto com os outros testes e na publicação: se falhar, a publicação para. Confere o repositório inteiro: segredo escrito no código (chaves, tokens, senhas), arquivo que nunca pode ser versionado (.env, chaves de assinatura), CSP do Tauri sem `unsafe-eval`/curinga, manifesto do Android (debug, tráfego http, componente exposto sem permissão, `QUERY_ALL_PACKAGES`), `eval`, HTML montado com texto (`innerHTML`), endereço `http://` fora da máquina local, segredo no log, HTTPS desligado e WebView com acesso perigoso.
- Exceção justificada = uma linha em `seguranca.permitidos.json` (regra, arquivo, trecho e MOTIVO de verdade); sem motivo, não vale. Texto digitado pela pessoa ou vindo de site/servidor nunca entra em HTML sem escapar (`textContent` ou `esc()`).
- O arquivo é o mesmo em todos os apps: mudou uma regra? Mude em todos. Achou uma brecha nova? Escreva primeiro um teste que a reproduz.


## Manual do app (aparece no botão "Manual" do Painel Dev)
- `MANUAL.md` na raiz explica o app: pastas, onde fica cada coisa, como voltar atrás. É público: só diz ONDE ficam as chaves, nunca os valores.
- Mudança importante (função nova, pasta nova, arquivo que passa a mandar em algo, regra nova, decisão): acrescente uma linha NO TOPO da tabela "Movimentações importantes" do `MANUAL.md` (data, o que mudou, onde) e ajuste o trecho que ficou velho. Os últimos commits o Painel Dev já mostra sozinho; o manual guarda o que vale lembrar.

## vetorial-kit (kit comum da suíte)
- `app/src/vetorial-kit/` é cópia do repositório vetorial-kit: não edite aqui (o teste `app/teste/vetorial-kit.test.mjs` falha). Mude no kit e leve de novo com `node scripts/levar.mjs <app>/src/vetorial-kit`.
- Usam o kit: validação da atualização (`atualizacao.ts`), aviso com barra no Windows (`AvisoAtualizacao` em `telas/Ajustes.tsx`, com adaptador para `ponte.atualizar*`), "O que há de novo" (`novidades.ts`, `telas/Novidades.tsx`) e o registro do tour (`apresentacao.ts`). Cores das caixas nas variáveis `--vk-*` em `index.css`. No Linux a atualização continua pelo terminal (apt).
