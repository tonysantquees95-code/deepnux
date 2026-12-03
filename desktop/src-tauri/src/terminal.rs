// Terminal do laboratório dentro de uma janela do DeepNux.
// Fala só com o Linux do laboratório (wsl.exe -d vynx-lab-<nome>, argumentos separados, nunca shell do Windows).
// O Linux ganha um terminal de verdade por `script` (pty dentro do laboratório); a tela é o xterm.js.
use std::io::{Read, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter};

struct Sessao { filho: Child, entrada: ChildStdin }
static SESSAO: Mutex<Option<Sessao>> = Mutex::new(None);

/// No Linux o DeepNux roda direto no computador: o terminal é o da própria pessoa (nunca como root).
pub fn linha_de_partida_local(colunas: u16, linhas: u16) -> String {
    format!("stty cols {colunas} rows {linhas}; export TERM=xterm-256color; export PATH=\"$HOME/.local/bin:$PATH\"; cd \"$HOME/vetorial\" 2>/dev/null || cd; clear\n")
}

/// Lê o `/proc/self/status`: o segundo número da linha `Uid:` é o usuário que vale (0 = root).
pub fn eh_root(status: &str) -> bool {
    status.lines().find_map(|l| l.strip_prefix("Uid:")).and_then(|r| r.split_whitespace().nth(1)).map(|u| u == "0").unwrap_or(true)
}

/// O comando que dá o terminal. `script` cria um pty de verdade; nenhum argumento tem espaço.
fn comando(completo: &str) -> Result<Command, String> {
    if cfg!(target_os = "linux") {
        let status = std::fs::read_to_string("/proc/self/status").map_err(|e| e.to_string())?;
        if eh_root(&status) { return Err("Abra o DeepNux com o seu usuário comum, nunca como administrador.".into()); }
        let mut c = Command::new("script");
        c.args(["-qf", "/dev/null"]);
        return Ok(c);
    }
    let mut c = Command::new("wsl.exe");
    c.args(["-d", completo, "-u", "root", "--", "script", "-qf", "/dev/null"]);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    Ok(c)
}

/// Limites do tamanho do terminal (colunas x linhas).
pub fn tamanho_valido(colunas: u16, linhas: u16) -> bool { (20..=400).contains(&colunas) && (5..=200).contains(&linhas) }

/// A primeira linha enviada ao Linux: tamanho, tipo do terminal, pasta dos projetos e limpa a tela. Só números entram do lado de fora.
pub fn linha_de_partida(colunas: u16, linhas: u16) -> String {
    format!("stty cols {colunas} rows {linhas}; export TERM=xterm-256color; cd /root/projetos 2>/dev/null; clear\n")
}

pub fn fechar() {
    if let Ok(mut g) = SESSAO.lock() {
        if let Some(mut s) = g.take() { let _ = s.filho.kill(); let _ = s.filho.wait(); }
    }
}

pub fn abrir(app: AppHandle, completo: String, colunas: u16, linhas: u16) -> Result<(), String> {
    if !tamanho_valido(colunas, linhas) { return Err("Tamanho de terminal inválido".into()); }
    fechar();
    let mut c = comando(&completo)?;
    c.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut filho = c.spawn().map_err(|e| format!("Não consegui abrir o terminal: {e}"))?;
    let mut entrada = filho.stdin.take().ok_or("Terminal sem entrada")?;
    let saida = filho.stdout.take().ok_or("Terminal sem saída")?;
    let erro = filho.stderr.take().ok_or("Terminal sem saída de erro")?;
    let partida = if cfg!(target_os = "linux") { linha_de_partida_local(colunas, linhas) } else { linha_de_partida(colunas, linhas) };
    entrada.write_all(partida.as_bytes()).map_err(|e| e.to_string())?;
    let _ = entrada.flush();
    if let Ok(mut g) = SESSAO.lock() { *g = Some(Sessao { filho, entrada }); }
    for mut fonte in [Box::new(saida) as Box<dyn Read + Send>, Box::new(erro)] {
        let app = app.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 4096];
            loop {
                match fonte.read(&mut buf) {
                    Ok(0) | Err(_) => break,
                    Ok(n) => { let _ = app.emit("terminal-saida", buf[..n].to_vec()); }
                }
            }
            let _ = app.emit("terminal-fim", ());
        });
    }
    Ok(())
}

pub fn escrever(dados: &str) -> Result<(), String> {
    if dados.len() > 65_536 { return Err("Texto grande demais".into()); }
    let mut g = SESSAO.lock().map_err(|_| "Terminal ocupado".to_string())?;
    let s = g.as_mut().ok_or("O terminal não está aberto")?;
    s.entrada.write_all(dados.as_bytes()).map_err(|e| e.to_string())?;
    s.entrada.flush().map_err(|e| e.to_string())
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn root_e_recusado() {
        assert!(eh_root("Name:\tx\nUid:\t0\t0\t0\t0\n"));
        assert!(eh_root("Uid:\t1000\t0\t0\t0\n"));
        assert!(!eh_root("Uid:\t1000\t1000\t1000\t1000\n"));
        assert!(eh_root(""));
    }
    #[test]
    fn partida_local_fica_na_pasta_da_pessoa() {
        let l = linha_de_partida_local(100, 30);
        assert!(l.starts_with("stty cols 100 rows 30;")); assert!(!l.contains("/root")); assert!(l.contains(".local/bin:$PATH")); assert_eq!(l.matches('\n').count(), 1);
    }
    #[test]
    fn tamanho_dentro_dos_limites() {
        assert!(tamanho_valido(80, 24)); assert!(tamanho_valido(400, 200));
        assert!(!tamanho_valido(10, 24)); assert!(!tamanho_valido(80, 2)); assert!(!tamanho_valido(500, 24));
    }
    #[test]
    fn linha_de_partida_so_tem_numeros_do_lado_de_fora() {
        let l = linha_de_partida(120, 30);
        assert!(l.starts_with("stty cols 120 rows 30;")); assert!(l.ends_with("clear\n"));
        assert_eq!(l.matches('\n').count(), 1);
    }
}
