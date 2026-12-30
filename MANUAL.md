# Manual — DeepNux

> Escrito para a Vetorial Tech. Não contém segredos: só diz ONDE ficam. Visão de todos os apps: Manual da Vetorial Tech (Drive).

Espaço seguro para desenvolvedores no Windows: laboratório Linux descartável (WSL2), emuladores de Android, Painel Dev com GitHub.

## Onde fica cada coisa
- `desktop/src-tauri/src/`: `main.rs`, `android.rs` (emulador oficial), `ldplayer.rs`, `terminal.rs`, `metricas.rs`, `projetos.rs` (cópias dos projetos), `apps.rs` (Meus apps), `atualizar.rs`. `app/src/telas/`: Início (a mesa), Projetos, Meus apps, Terminal, Laboratório, Android, Painel Dev, Arquivos, Ajustes.
- Só mexe em distribuições `vynx-lab-*`. O DeepNux não guarda token do GitHub.
- Fluxo `app.yml`: verifica, testa o Rust, gera `VynxSetup.exe` e publica `1.N`.
- Atualização por dentro: só da release oficial (`deepnux`, aceitando o nome antigo `vynx` na transição), com SHA-256 obrigatório e reconferido antes de instalar, em pasta temporária imprevisível; no Linux o comando da ilha confere o SHA-256 publicado antes do `sudo apt install`.

## Padrão da suíte (vale para este app)
- `novidades.ts` / `Novidades.kt`: tela "O que há de novo"; `apresentacao.ts`: tour e termos (`VERSAO_DOS_TERMOS`).
- `teste/` (lógica) e `teste/seguranca.test.mjs` (segurança; se falha, a publicação para); `teste-visual/` (9 tamanhos).
- `FeedbackDoApp`: "Enviar feedback ou reportar um erro" abre a página do servidor.
- Atualização por dentro: o app pergunta ao servidor `/atualizacao`, que olha as publicações (tags) deste repositório.
- A chave de assinatura dos APKs não está aqui: o fluxo pede ao servidor (`REPOS_PERMITIDOS`).


## Como voltar atrás se algo quebrar
- No GitHub: aba **Actions** mostra o fluxo vermelho; **Code › Commits** mostra o commit culpado; abra o commit e toque em **⋯ › Revert** (cria um commit novo que desfaz o anterior).
- O número da versão sempre sobe: a versão boa volta como número novo, nunca se republica um número antigo.
- Banco de dados e dados dos usuários não voltam com o código (migrações só andam para frente).

## Movimentações importantes
Uma linha por mudança que valha lembrar (a mais nova em cima). O Painel Dev também mostra os últimos commits automaticamente.

| Data | O que mudou | Onde |
| --- | --- | --- |
| 2026-12-30 | Sem repetição: saíram a aba Builds e testes, a janela Documentos (virou o app Vlop Clean) e o token guardado; botão Ligar o GitHub no Linux; APK do emulador vem do servidor com SHA-256 obrigatório; um caminho só do celular para o PC. Termos na versão 9 | `app/src/telas/PainelOficial.tsx`, `Casca.tsx`, `Projetos.tsx`, `Laboratorio.tsx`, `android.ts`, `desktop/src-tauri/src/android.rs`, `projetos.rs` |
| 2026-12-30 | Visual novo: logo único em vetor, mesa com conversa, projetos, builds e celular, ícones no "D" com uma cor por app, 7 cores e 5 papéis de parede, janelas que mudam de tamanho. Janelas carregam só quando abrem (menos peso ao ligar) | `app/src/telas/Casca.tsx`, `Inicio.tsx`, `PapelDeParede.tsx`, `icones.tsx`, `aparencia.ts`, `app/src/marca/`, `desktop/app-icon.png` |
| 2026-12-30 | Projetos e builds vêm do servidor do Painel Dev com o Vetorial ID (só os dados, nunca o token); no Linux: baixar, atualizar e enviar projeto, Meus apps, terminal com abas; atalho do Muse no navegador. Termos na versão 8 | `app/src/nuvem.ts`, `forge.ts`, `copias.ts`, `meusapps.ts`, `telas/Projetos.tsx`, `MeusApps.tsx`, `Terminal.tsx`, `desktop/src-tauri/src/projetos.rs`, `apps.rs`, `terminal.rs` |
| 2026-12-16 | Painel Dev abre o painel oficial (`telas/PainelOficial.tsx`, `painelOficial.ts`); builds do computador viram a aba Builds e testes; aviso de versão nova no Linux (`atualizacao.ts`). | repositórios `vynx` e `vetorial-dev-center` |
| 2026-12-14 | Token do GitHub só do próprio dono: o app não pede mais o token ao servidor ao entrar (o servidor deixou de entregar). Painel Dev ensina a criar um token fine-grained só leitura e, se o GitHub recusar o token guardado, volta para a tela de conectar. Termos v7 | `app/src/conta.ts`, `app/src/telas/PainelDev.tsx`, `app/src/apresentacao.ts`, `app/src/novidades.ts` |
| 2026-12-14 | Pixo da ilha em vetor (`PixoAnimado`, SVG com animação CSS) no lugar dos quadros PNG e da esfera da Mayvis: ok pisca; rodando varre com os olhos, pulsa a antena e tem a faísca girando; falhou balança a cabeça com antena vermelha; dormindo fecha os olhos e solta Zzz. Brilho da borda continua; parado com movimento reduzido | `app/src/telas/Ilha.tsx`, `PixoAnimado.tsx`, `PixoAnimado.css` |
| 2026-12-14 | Ilha do Pixo trabalhando: com build rodando (e animações ligadas), o selo de "trabalhando" da suíte (esfera de pontos da Mayvis AI, ciclo de 1,6 s) entra no lugar do ponto e um brilho neon corre em volta da borda | `app/src/telas/Ilha.tsx`, `SeloTrabalhando.tsx`, `index.css` (`.ilha-trabalhando`) |
| 2026-12-11 | Auditoria lote 1: atualizador (Windows e Linux) só aceita a release oficial do DeepNux (repo novo ou antigo) com SHA-256 obrigatório e reconferido antes de instalar, em pasta imprevisível; listas da suíte com repositórios novos e 15 Browser no lugar de Vixial (teste de nomes barra o nome antigo) | `desktop/src-tauri/src/atualizar.rs`, `app/src/atualizacao.ts`, `app/src/github.ts`, `app/src/android.ts`, `app/src/ilha.ts` |
| 2026-12-09 | Faixa de uso do computador abaixo da data no Linux (`/proc`, AMD, NVIDIA); Pixo diz quais apps o GitHub não respondeu; termos v6 | `desktop/src-tauri/src/metricas.rs`, `app/src/telas/Faixa.tsx`, `Casca.tsx`, `Ilha.tsx` |
| 2026-12-04 | Caixa de entrada no Linux: o que o celular manda aparece numa janela e vai para Downloads/DeepNux (pacote 1.0.6) | `app/src/telas/Entrada.tsx`, `app/src/entrada.ts`, `desktop/src-tauri/src/entrada.rs` |
| 2026-12-09 | Emulador de Android no Linux (aba Android, só o emulador do Google; LDPlayer segue só no Windows): pastas em `~/.local/share/deepnux/android`, JDK e ferramentas de Linux, celular virtual leve (2 GB, 2 núcleos), aviso de `/dev/kvm` com o comando para o grupo kvm. Termos subiram para a versão 5 | `desktop/src-tauri/src/android.rs`, `app/src/telas/Android.tsx`, `app/src/android.ts`, `app/src/apresentacao.ts` |
| 2026-12-09 | Painel Dev interno com os nomes novos (Mayvis AI, Vlop Clean, RoyalHub); saem V-Space, Voxix e Vetogoshi; entram Brazzuca e Aetheris. Teste `nomes.test.mjs` barra nome antigo em texto visível (igual ao dos outros repositórios) | `app/src/github.ts`, `app/src/android.ts`, `app/teste/nomes.test.mjs` |
| 2026-12-04 | Claude ao vivo atualiza o vetorial-cerebro (`git pull --ff-only`) antes de cada pedido e mostra o texto formatado | `claude.rs`, `claude.ts`, `ClaudeAoVivo.tsx` |
| 2026-12-04 | Claude ao vivo no Linux: Claude Code dentro do DeepNux, Pixos em paralelo, prévia na porta 4321, commit só com ok, tradutor local opcional | `app/src/claude.ts`, `app/src/telas/ClaudeAoVivo.tsx`, `desktop/src-tauri/src/claude.rs`, `traduzir.py` |
| 2026-12-02 | Nome novo é só o que aparece na tela: repositórios e arquivos continuam `Vindex`, `Vindex.apk` e `Velox.apk` | `app/src/android.ts`, `app/src/github.ts` |
| 2026-12-02 | Estúdio (menu), Cenas, modo claro, personalização da barra e do Pixo, atalhos do terminal no Pixo; legenda do menu do Linux sem o nome antigo | `app/src/aparencia.ts`, `app/src/estiloAtual.ts`, `app/src/telas/Estudio.tsx`, `app/src/atalhos.ts`, `desktop/src-tauri/Cargo.toml` |
| 2026-12-02 | No Linux, o Pixo tem o botão Atualizar o DeepNux (comando fixo que baixa o .deb da última publicação). Ícone sem fundo | `app/src/ilha.ts`, `app/src/telas/Ilha.tsx`, `desktop/app-icon.png` |
| 2026-12-02 | Barra das janelas no formato do Linux Mint (título no centro, botões à direita). Testado no Linux Mint com terminal e Claude | `app/src/telas/Casca.tsx` |
| 2026-12-02 | Nome DeepNux, ícone e banner novos; ilha centralizada, barra de apps embaixo e menu ☰ (do desenho "V-Space OS: ilha e barra centralizada"). Chaves internas e pastas seguem "vynx" | `app/src/telas/Casca.tsx`, `Menu.tsx`, `app/src/marca/`, `desktop/app-icon.png` |
| 2026-12-02 | Versão Linux (.deb): sem laboratório; o terminal é o do computador, com o usuário comum (recusa root). Só Início, Terminal, Painel Dev, Documentos e Ajustes. Sem atualização por dentro ainda | `app/src/sistema.ts`, `desktop/src-tauri/src/terminal.rs`, `tauri.linux.conf.json`, `app.yml` |
| 2026-12-02 | Ilha do Pixo na barra do topo: situação dos builds e caixa de pedidos que escreve no terminal do laboratório (nunca no Windows) | `app/src/telas/Ilha.tsx`, `ilha.ts`, `pixoBus.ts`, `pixo/` |
| 2026-11-28 | Emojis usados como ícone de tela viraram desenhos no padrão de ícones do app (apresentação, permissões e botões). Regra: ícone novo nunca é emoji; o teclado de emojis do chat continua. | `app/src/icones.tsx` e telas |
| 2026-11-27 | Manual criado | `MANUAL.md` |
