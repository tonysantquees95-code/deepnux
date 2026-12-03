// Atalhos do terminal (bash) mostrados no Pixo. Dentro de um programa aberto (como o Claude) alguns mudam.
export const ATALHOS: { tecla: string; titulo: string; texto: string }[] = [
  { tecla: "Tab", titulo: "Completar o nome", texto: "Escreva o começo de um comando, pasta ou arquivo e aperte Tab. Se houver mais de uma opção, aperte duas vezes para ver todas." },
  { tecla: "↑ e ↓", titulo: "Comandos anteriores", texto: "A seta para cima traz o último comando; continue apertando para voltar mais. A seta para baixo avança." },
  { tecla: "Ctrl + R", titulo: "Procurar no histórico", texto: "Aperte e digite um pedaço de um comando antigo. Ctrl+R de novo mostra o anterior; Enter executa; Esc deixa editar." },
  { tecla: "Ctrl + C", titulo: "Parar o que está rodando", texto: "Interrompe o programa da vez. Também descarta a linha que você estava escrevendo." },
  { tecla: "Ctrl + L", titulo: "Limpar a tela", texto: "Some com o que está acima, sem apagar a linha atual. É o mesmo que o comando clear." },
  { tecla: "Ctrl + A e Ctrl + E", titulo: "Ir para o começo ou o fim", texto: "Ctrl+A leva o cursor ao começo da linha; Ctrl+E leva ao fim." },
  { tecla: "Ctrl + U e Ctrl + K", titulo: "Apagar um lado da linha", texto: "Ctrl+U apaga do cursor até o começo; Ctrl+K apaga do cursor até o fim." },
  { tecla: "Ctrl + W", titulo: "Apagar a última palavra", texto: "Apaga a palavra antes do cursor, bom para corrigir o final de um caminho." },
  { tecla: "Ctrl + Y", titulo: "Colar o que apagou", texto: "Traz de volta o último trecho apagado com Ctrl+U, Ctrl+K ou Ctrl+W." },
  { tecla: "sudo !!", titulo: "Repetir como administrador", texto: "!! é o comando anterior. sudo !! roda ele de novo pedindo a senha. Leia antes de apertar Enter." },
  { tecla: "cd -", titulo: "Voltar à pasta de antes", texto: "Alterna entre a pasta atual e a anterior. Só cd, sem nada, vai para a sua pasta pessoal." },
  { tecla: "Ctrl + Z e fg", titulo: "Pausar e retomar", texto: "Ctrl+Z pausa o programa e devolve o terminal. Escreva fg para voltar a ele." },
  { tecla: "Ctrl + D", titulo: "Encerrar", texto: "Com a linha vazia, sai do programa ou fecha o terminal. Cuidado para não fechar sem querer." },
];
